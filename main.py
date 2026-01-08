import eel
import psutil
import os
import shutil
import tempfile
import ctypes
import sys
import winreg
import subprocess
import socket
import time
from pathlib import Path
from datetime import datetime, timedelta
import win32api
import win32con
import win32service
import win32serviceutil
import wmi

# Inicializar Eel
eel.init('web')

# Variables globales para monitoreo
historial_cpu = []
historial_memoria = []
historial_red = []
ultimo_net_io = psutil.net_io_counters()
ultimo_tiempo = time.time()

def es_administrador():
    """Verifica si el script se está ejecutando como administrador"""
    try:
        return ctypes.windll.shell32.IsUserAnAdmin()
    except:
        return False

@eel.expose
def verificar_administrador():
    """Expone la verificación de permisos a JavaScript"""
    return es_administrador()

@eel.expose
def solicitar_administrador():
    """Reinicia el programa con permisos de administrador"""
    if not es_administrador():
        try:
            ctypes.windll.shell32.ShellExecuteW(
                None, "runas", sys.executable, " ".join(sys.argv), None, 1
            )
            sys.exit()
        except Exception as e:
            return {'exito': False, 'mensaje': str(e)}
    return {'exito': True, 'mensaje': 'Ya tienes permisos de administrador'}

@eel.expose
def obtener_procesos():
    """Obtiene la lista de procesos en ejecución"""
    procesos = []
    for proc in psutil.process_iter(['pid', 'name', 'cpu_percent', 'memory_info', 'status']):
        try:
            info = proc.info
            procesos.append({
                'pid': info['pid'],
                'nombre': info['name'],
                'cpu': round(proc.cpu_percent(interval=0.1), 2),
                'memoria': round(info['memory_info'].rss / (1024 * 1024), 2),
                'estado': info['status']
            })
        except (psutil.NoSuchProcess, psutil.AccessDenied):
            pass
    
    procesos.sort(key=lambda x: x['memoria'], reverse=True)
    return procesos

@eel.expose
def finalizar_proceso(pid):
    """Finaliza un proceso por su PID"""
    try:
        proceso = psutil.Process(pid)
        nombre = proceso.name()
        proceso.terminate()
        proceso.wait(timeout=3)
        return {'exito': True, 'mensaje': f'Proceso "{nombre}" finalizado correctamente'}
    except psutil.NoSuchProcess:
        return {'exito': False, 'mensaje': 'El proceso ya no existe'}
    except psutil.AccessDenied:
        return {'exito': False, 'mensaje': 'Acceso denegado. Ejecuta el programa como administrador'}
    except Exception as e:
        return {'exito': False, 'mensaje': f'Error: {str(e)}'}

@eel.expose
def obtener_informacion_sistema():
    """Obtiene información general del sistema"""
    global historial_cpu, historial_memoria
    
    cpu_percent = psutil.cpu_percent(interval=1)
    memoria = psutil.virtual_memory()
    disco = psutil.disk_usage('/')
    
    # Guardar historial
    historial_cpu.append(cpu_percent)
    historial_memoria.append(memoria.percent)
    if len(historial_cpu) > 60:
        historial_cpu.pop(0)
        historial_memoria.pop(0)
    
    return {
        'cpu': cpu_percent,
        'memoria_usada': round(memoria.used / (1024**3), 2),
        'memoria_total': round(memoria.total / (1024**3), 2),
        'memoria_percent': memoria.percent,
        'disco_usado': round(disco.used / (1024**3), 2),
        'disco_total': round(disco.total / (1024**3), 2),
        'disco_percent': disco.percent,
        'historial_cpu': historial_cpu,
        'historial_memoria': historial_memoria
    }

# ============= PROGRAMAS DE INICIO =============
@eel.expose
def obtener_programas_inicio():
    """Obtiene programas que se ejecutan al inicio de Windows"""
    programas = []
    rutas_registro = [
        (winreg.HKEY_CURRENT_USER, r"Software\Microsoft\Windows\CurrentVersion\Run"),
        (winreg.HKEY_LOCAL_MACHINE, r"Software\Microsoft\Windows\CurrentVersion\Run"),
    ]
    
    for hkey, ruta in rutas_registro:
        try:
            key = winreg.OpenKey(hkey, ruta, 0, winreg.KEY_READ)
            i = 0
            while True:
                try:
                    nombre, valor, tipo = winreg.EnumValue(key, i)
                    programas.append({
                        'nombre': nombre,
                        'ruta': valor,
                        'ubicacion': 'Usuario' if hkey == winreg.HKEY_CURRENT_USER else 'Sistema',
                        'habilitado': True
                    })
                    i += 1
                except OSError:
                    break
            winreg.CloseKey(key)
        except:
            pass
    
    return programas

@eel.expose
def deshabilitar_programa_inicio(nombre, es_sistema):
    """Deshabilita un programa del inicio"""
    try:
        hkey = winreg.HKEY_LOCAL_MACHINE if es_sistema else winreg.HKEY_CURRENT_USER
        ruta = r"Software\Microsoft\Windows\CurrentVersion\Run"
        key = winreg.OpenKey(hkey, ruta, 0, winreg.KEY_ALL_ACCESS)
        winreg.DeleteValue(key, nombre)
        winreg.CloseKey(key)
        return {'exito': True, 'mensaje': f'"{nombre}" deshabilitado del inicio'}
    except Exception as e:
        return {'exito': False, 'mensaje': f'Error: {str(e)}'}

# ============= MONITOR DE RED =============
@eel.expose
def obtener_conexiones_red():
    """Obtiene procesos con conexiones de red activas"""
    global ultimo_net_io, ultimo_tiempo, historial_red
    
    conexiones = []
    procesos_red = {}
    
    # Obtener velocidades de red
    net_io = psutil.net_io_counters()
    tiempo_actual = time.time()
    tiempo_delta = tiempo_actual - ultimo_tiempo
    
    if tiempo_delta > 0:
        velocidad_bajada = (net_io.bytes_recv - ultimo_net_io.bytes_recv) / tiempo_delta / 1024  # KB/s
        velocidad_subida = (net_io.bytes_sent - ultimo_net_io.bytes_sent) / tiempo_delta / 1024  # KB/s
    else:
        velocidad_bajada = velocidad_subida = 0
    
    ultimo_net_io = net_io
    ultimo_tiempo = tiempo_actual
    
    # Guardar historial
    historial_red.append({'bajada': velocidad_bajada, 'subida': velocidad_subida})
    if len(historial_red) > 60:
        historial_red.pop(0)
    
    for conn in psutil.net_connections(kind='inet'):
        try:
            if conn.pid:
                proc = psutil.Process(conn.pid)
                nombre = proc.name()
                
                if nombre not in procesos_red:
                    procesos_red[nombre] = {
                        'nombre': nombre,
                        'pid': conn.pid,
                        'conexiones': 0,
                        'estado': conn.status
                    }
                procesos_red[nombre]['conexiones'] += 1
        except:
            pass
    
    return {
        'procesos': list(procesos_red.values()),
        'velocidad_bajada': round(velocidad_bajada, 2),
        'velocidad_subida': round(velocidad_subida, 2),
        'historial': historial_red
    }

# ============= INFORMACIÓN DE HARDWARE =============
@eel.expose
def obtener_info_hardware():
    """Obtiene información detallada del hardware"""
    try:
        w = wmi.WMI(namespace="root\OpenHardwareMonitor")
        temperaturas = []
        
        for sensor in w.Sensor():
            if 'temperature' in sensor.SensorType.lower():
                temperaturas.append({
                    'nombre': sensor.Name,
                    'valor': round(sensor.Value, 1) if sensor.Value else 0
                })
        
        # Información básica del sistema
        cpu_info = {
            'nombre': subprocess.check_output("wmic cpu get name", shell=True).decode().split('\n')[1].strip(),
            'nucleos': psutil.cpu_count(logical=False),
            'hilos': psutil.cpu_count(logical=True),
            'frecuencia': round(psutil.cpu_freq().current, 2) if psutil.cpu_freq() else 0
        }
        
        # Información de batería
        bateria = psutil.sensors_battery()
        bateria_info = None
        if bateria:
            bateria_info = {
                'porcentaje': bateria.percent,
                'conectado': bateria.power_plugged,
                'tiempo_restante': bateria.secsleft if bateria.secsleft != -1 else None
            }
        
        return {
            'exito': True,
            'temperaturas': temperaturas,
            'cpu': cpu_info,
            'bateria': bateria_info
        }
    except Exception as e:
        return {'exito': False, 'mensaje': f'Error: {str(e)}', 'temperaturas': [], 'cpu': {}, 'bateria': None}

# ============= SERVICIOS DE WINDOWS =============
@eel.expose
def obtener_servicios():
    """Obtiene lista de servicios de Windows"""
    servicios = []
    try:
        for servicio in psutil.win_service_iter():
            info = servicio.as_dict()
            servicios.append({
                'nombre': info['name'],
                'display_name': info['display_name'],
                'estado': info['status'],
                'inicio': info['start_type']
            })
    except Exception as e:
        return {'exito': False, 'mensaje': str(e)}
    
    return servicios

@eel.expose
def controlar_servicio(nombre, accion):
    """Controla un servicio (iniciar/detener/reiniciar)"""
    try:
        if accion == 'iniciar':
            win32serviceutil.StartService(nombre)
            mensaje = f'Servicio "{nombre}" iniciado'
        elif accion == 'detener':
            win32serviceutil.StopService(nombre)
            mensaje = f'Servicio "{nombre}" detenido'
        elif accion == 'reiniciar':
            win32serviceutil.RestartService(nombre)
            mensaje = f'Servicio "{nombre}" reiniciado'
        
        return {'exito': True, 'mensaje': mensaje}
    except Exception as e:
        return {'exito': False, 'mensaje': f'Error: {str(e)}'}

# ============= LIMPIEZA AVANZADA =============
@eel.expose
def limpiar_temporales():
    """Limpia archivos temporales del sistema"""
    try:
        temp_dir = tempfile.gettempdir()
        archivos_eliminados = 0
        espacio_liberado = 0
        
        for item in Path(temp_dir).iterdir():
            try:
                if item.is_file():
                    tamaño = item.stat().st_size
                    item.unlink()
                    archivos_eliminados += 1
                    espacio_liberado += tamaño
                elif item.is_dir():
                    tamaño = sum(f.stat().st_size for f in item.rglob('*') if f.is_file())
                    shutil.rmtree(item)
                    archivos_eliminados += 1
                    espacio_liberado += tamaño
            except:
                continue
        
        espacio_mb = round(espacio_liberado / (1024 * 1024), 2)
        return {
            'exito': True,
            'mensaje': f'Limpieza completada: {archivos_eliminados} elementos eliminados',
            'espacio': espacio_mb
        }
    except Exception as e:
        return {'exito': False, 'mensaje': f'Error: {str(e)}', 'espacio': 0}

@eel.expose
def vaciar_papelera():
    """Vacía la papelera de reciclaje"""
    try:
        result = subprocess.run(['powershell', '-Command', 'Clear-RecycleBin -Force'], 
                              capture_output=True, text=True)
        return {'exito': True, 'mensaje': 'Papelera vaciada correctamente'}
    except Exception as e:
        return {'exito': False, 'mensaje': f'Error: {str(e)}'}

@eel.expose
def limpiar_cache_navegadores():
    """Limpia caché de navegadores populares"""
    navegadores = {
        'Chrome': os.path.join(os.getenv('LOCALAPPDATA'), 'Google', 'Chrome', 'User Data', 'Default', 'Cache'),
        'Edge': os.path.join(os.getenv('LOCALAPPDATA'), 'Microsoft', 'Edge', 'User Data', 'Default', 'Cache'),
        'Firefox': os.path.join(os.getenv('APPDATA'), 'Mozilla', 'Firefox', 'Profiles')
    }
    
    espacio_total = 0
    navegadores_limpiados = []
    
    for nombre, ruta in navegadores.items():
        try:
            if os.path.exists(ruta):
                if nombre == 'Firefox':
                    for profile in os.listdir(ruta):
                        cache_path = os.path.join(ruta, profile, 'cache2')
                        if os.path.exists(cache_path):
                            espacio = sum(f.stat().st_size for f in Path(cache_path).rglob('*') if f.is_file())
                            shutil.rmtree(cache_path, ignore_errors=True)
                            espacio_total += espacio
                else:
                    espacio = sum(f.stat().st_size for f in Path(ruta).rglob('*') if f.is_file())
                    shutil.rmtree(ruta, ignore_errors=True)
                    espacio_total += espacio
                
                navegadores_limpiados.append(nombre)
        except:
            pass
    
    espacio_mb = round(espacio_total / (1024 * 1024), 2)
    return {
        'exito': True,
        'mensaje': f'Navegadores limpiados: {", ".join(navegadores_limpiados)}',
        'espacio': espacio_mb
    }

# ============= OPTIMIZACIÓN =============
@eel.expose
def liberar_memoria():
    """Libera memoria RAM"""
    try:
        import ctypes
        ctypes.windll.psapi.EmptyWorkingSet(-1)
        return {'exito': True, 'mensaje': 'Memoria liberada correctamente'}
    except Exception as e:
        return {'exito': False, 'mensaje': f'Error: {str(e)}'}

# ============= APLICACIONES INSTALADAS =============
@eel.expose
def obtener_aplicaciones():
    """Obtiene lista de aplicaciones instaladas"""
    aplicaciones = []
    rutas = [
        r"SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall",
        r"SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall"
    ]
    
    for ruta in rutas:
        try:
            key = winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE, ruta)
            for i in range(winreg.QueryInfoKey(key)[0]):
                try:
                    subkey_name = winreg.EnumKey(key, i)
                    subkey = winreg.OpenKey(key, subkey_name)
                    try:
                        nombre = winreg.QueryValueEx(subkey, "DisplayName")[0]
                        version = winreg.QueryValueEx(subkey, "DisplayVersion")[0] if "DisplayVersion" in [winreg.EnumValue(subkey, j)[0] for j in range(winreg.QueryInfoKey(subkey)[1])] else "N/A"
                        aplicaciones.append({'nombre': nombre, 'version': version})
                    except:
                        pass
                    winreg.CloseKey(subkey)
                except:
                    pass
            winreg.CloseKey(key)
        except:
            pass
    
    return aplicaciones

# ============= HERRAMIENTAS DE RED =============
@eel.expose
def obtener_puertos_abiertos():
    """Obtiene puertos abiertos en el sistema"""
    puertos = []
    for conn in psutil.net_connections(kind='inet'):
        if conn.status == 'LISTEN':
            try:
                proc = psutil.Process(conn.pid) if conn.pid else None
                puertos.append({
                    'puerto': conn.laddr.port,
                    'proceso': proc.name() if proc else 'Sistema',
                    'pid': conn.pid
                })
            except:
                pass
    return puertos

@eel.expose
def hacer_ping(host):
    """Hace ping a un host"""
    try:
        resultado = subprocess.run(['ping', '-n', '4', host], capture_output=True, text=True, timeout=10)
        return {'exito': True, 'resultado': resultado.stdout}
    except Exception as e:
        return {'exito': False, 'mensaje': f'Error: {str(e)}'}

# ============= GESTIÓN DE ENERGÍA =============
@eel.expose
def programar_apagado(minutos):
    """Programa el apagado del sistema"""
    try:
        segundos = minutos * 60
        subprocess.run(['shutdown', '/s', '/t', str(segundos)])
        return {'exito': True, 'mensaje': f'Sistema se apagará en {minutos} minutos'}
    except Exception as e:
        return {'exito': False, 'mensaje': f'Error: {str(e)}'}

@eel.expose
def cancelar_apagado():
    """Cancela el apagado programado"""
    try:
        subprocess.run(['shutdown', '/a'])
        return {'exito': True, 'mensaje': 'Apagado cancelado'}
    except Exception as e:
        return {'exito': False, 'mensaje': f'Error: {str(e)}'}

@eel.expose
def buscar_proceso(termino):
    """Busca procesos que coincidan con el término"""
    procesos = obtener_procesos()
    if not termino:
        return procesos
    
    termino = termino.lower()
    return [p for p in procesos if termino in p['nombre'].lower()]

# Iniciar la aplicación
if __name__ == '__main__':
    try:
        if es_administrador():
            print("✓ Ejecutando con permisos de administrador")
        else:
            print("⚠ Ejecutando sin permisos de administrador")
            print("  Algunas funciones pueden estar limitadas")
        
        eel.start('index.html', size=(1400, 900), port=8080)
    except Exception as e:
        print(f"Error al iniciar la aplicación: {e}")
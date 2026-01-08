let procesosCargados = [];
let esAdministrador = false;

// ============= VERIFICACIÓN DE PERMISOS =============
async function verificarPermisos() {
    try {
        esAdministrador = await eel.verificar_administrador()();
        const badge = document.getElementById('admin-status');
        
        if (esAdministrador) {
            badge.className = 'badge bg-success';
            badge.innerHTML = '<i class="bi bi-shield-check"></i> Administrador';
        } else {
            badge.className = 'badge bg-warning text-dark';
            badge.innerHTML = '<i class="bi bi-shield-exclamation"></i> Usuario Normal';
            
            Swal.fire({
                title: '⚠️ Permisos Limitados',
                html: 'La aplicación está ejecutándose sin permisos de administrador.<br><br>' +
                      'Algunas funciones pueden estar limitadas.',
                icon: 'warning',
                showCancelButton: true,
                confirmButtonText: '🔐 Ejecutar como Administrador',
                cancelButtonText: 'Continuar Sin Permisos',
                confirmButtonColor: '#667eea',
                cancelButtonColor: '#6c757d'
            }).then((result) => {
                if (result.isConfirmed) {
                    solicitarPermisos();
                }
            });
        }
    } catch (error) {
        console.error('Error al verificar permisos:', error);
    }
}

async function solicitarPermisos() {
    try {
        await eel.solicitar_administrador()();
    } catch (error) {
        console.error('Error al solicitar permisos:', error);
    }
}

function mostrarNotificacion(titulo, mensaje, tipo = 'info') {
    const Toast = Swal.mixin({
        toast: true,
        position: 'bottom-end',
        showConfirmButton: false,
        timer: 3000,
        timerProgressBar: true
    });

    Toast.fire({ icon: tipo, title: titulo, text: mensaje });
}

// ============= INFORMACIÓN DEL SISTEMA =============
async function actualizarInfoSistema() {
    try {
        const info = await eel.obtener_informacion_sistema()();
        
        document.getElementById('cpu-usage').textContent = `${info.cpu}%`;
        document.getElementById('cpu-bar').style.width = `${info.cpu}%`;
        
        document.getElementById('memoria-usage').textContent = 
            `${info.memoria_usada} GB / ${info.memoria_total} GB`;
        document.getElementById('memoria-bar').style.width = `${info.memoria_percent}%`;
        
        document.getElementById('disco-usage').textContent = 
            `${info.disco_usado} GB / ${info.disco_total} GB`;
        document.getElementById('disco-bar').style.width = `${info.disco_percent}%`;
    } catch (error) {
        console.error('Error al actualizar info del sistema:', error);
    }
}

// ============= PROCESOS =============
async function actualizarProcesos() {
    try {
        const tabla = document.getElementById('tabla-procesos');
        tabla.innerHTML = '<tr><td colspan="5" class="text-center"><div class="spinner-border text-primary"></div></td></tr>';
        
        procesosCargados = await eel.obtener_procesos()();
        mostrarProcesos(procesosCargados);
        mostrarNotificacion('Actualizado', 'Procesos actualizados', 'success');
    } catch (error) {
        mostrarNotificacion('Error', 'Error al cargar procesos', 'error');
    }
}

function mostrarProcesos(procesos) {
    const tabla = document.getElementById('tabla-procesos');
    
    if (procesos.length === 0) {
        tabla.innerHTML = '<tr><td colspan="5" class="text-center text-muted">No se encontraron procesos</td></tr>';
        return;
    }
    
    tabla.innerHTML = procesos.map(proc => `
        <tr class="process-row">
            <td><strong>${proc.nombre}</strong></td>
            <td><span class="badge bg-secondary">${proc.pid}</span></td>
            <td>${proc.cpu}%</td>
            <td>${proc.memoria} MB</td>
            <td>
                <button class="btn btn-sm btn-danger" onclick="finalizarProceso(${proc.pid}, '${proc.nombre}')">
                    <i class="bi bi-x-circle"></i> Finalizar
                </button>
            </td>
        </tr>
    `).join('');
}

async function finalizarProceso(pid, nombre) {
    const result = await Swal.fire({
        title: '¿Finalizar proceso?',
        html: `¿Estás seguro de que quieres finalizar<br><strong>"${nombre}"</strong>?`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Sí, finalizar',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#f5576c',
        cancelButtonColor: '#6c757d'
    });

    if (!result.isConfirmed) return;

    Swal.fire({
        title: 'Finalizando...',
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading()
    });
    
    try {
        const resultado = await eel.finalizar_proceso(pid)();
        
        if (resultado.exito) {
            await Swal.fire('¡Éxito!', resultado.mensaje, 'success');
            await actualizarProcesos();
        } else {
            await Swal.fire('Advertencia', resultado.mensaje, 'warning');
            
            if (resultado.mensaje.includes('administrador') && !esAdministrador) {
                const reiniciar = await Swal.fire({
                    title: 'Permisos Insuficientes',
                    text: '¿Deseas reiniciar como administrador?',
                    icon: 'question',
                    showCancelButton: true,
                    confirmButtonText: 'Reiniciar como Admin'
                });
                
                if (reiniciar.isConfirmed) solicitarPermisos();
            }
        }
    } catch (error) {
        await Swal.fire('Error', 'Error al finalizar el proceso', 'error');
    }
}

async function buscarProceso() {
    const termino = document.getElementById('buscar-proceso').value;
    try {
        const procesos = await eel.buscar_proceso(termino)();
        mostrarProcesos(procesos);
    } catch (error) {
        console.error('Error al buscar:', error);
    }
}

// ============= PROGRAMAS DE INICIO =============
async function cargarProgramasInicio() {
    Swal.fire({
        title: 'Cargando...',
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading()
    });
    
    try {
        const programas = await eel.obtener_programas_inicio()();
        const tabla = document.getElementById('tabla-inicio');
        
        Swal.close();
        
        if (programas.length === 0) {
            tabla.innerHTML = '<tr><td colspan="3" class="text-center text-muted">No hay programas de inicio</td></tr>';
            return;
        }
        
        tabla.innerHTML = programas.map(prog => `
            <tr>
                <td><strong>${prog.nombre}</strong><br><small class="text-muted">${prog.ruta}</small></td>
                <td><span class="badge bg-info">${prog.ubicacion}</span></td>
                <td>
                    <button class="btn btn-sm btn-danger" onclick="deshabilitarInicio('${prog.nombre}', ${prog.ubicacion === 'Sistema'})">
                        <i class="bi bi-x-circle"></i> Deshabilitar
                    </button>
                </td>
            </tr>
        `).join('');
    } catch (error) {
        Swal.fire('Error', 'Error al cargar programas', 'error');
    }
}

async function deshabilitarInicio(nombre, esSistema) {
    const result = await Swal.fire({
        title: '¿Deshabilitar del inicio?',
        text: `¿Quieres deshabilitar "${nombre}"?`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Sí, deshabilitar'
    });

    if (!result.isConfirmed) return;

    try {
        const resultado = await eel.deshabilitar_programa_inicio(nombre, esSistema)();
        
        if (resultado.exito) {
            await Swal.fire('¡Éxito!', resultado.mensaje, 'success');
            await cargarProgramasInicio();
        } else {
            await Swal.fire('Error', resultado.mensaje, 'error');
        }
    } catch (error) {
        await Swal.fire('Error', 'Error al deshabilitar programa', 'error');
    }
}

// ============= MONITOR DE RED =============
async function actualizarRed() {
    try {
        const datos = await eel.obtener_conexiones_red()();
        
        document.getElementById('velocidad-bajada').textContent = `${datos.velocidad_bajada} KB/s`;
        document.getElementById('velocidad-subida').textContent = `${datos.velocidad_subida} KB/s`;
        
        const tabla = document.getElementById('tabla-red');
        
        if (datos.procesos.length === 0) {
            tabla.innerHTML = '<tr><td colspan="4" class="text-center text-muted">No hay conexiones activas</td></tr>';
            return;
        }
        
        tabla.innerHTML = datos.procesos.map(proc => `
            <tr>
                <td><strong>${proc.nombre}</strong></td>
                <td><span class="badge bg-secondary">${proc.pid}</span></td>
                <td>${proc.conexiones}</td>
                <td><span class="badge bg-success">${proc.estado}</span></td>
            </tr>
        `).join('');
    } catch (error) {
        console.error('Error al actualizar red:', error);
    }
}

// ============= HARDWARE =============
async function cargarHardware() {
    Swal.fire({
        title: 'Cargando información...',
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading()
    });
    
    try {
        const datos = await eel.obtener_info_hardware()();
        
        Swal.close();
        
        // CPU
        document.getElementById('info-cpu').innerHTML = `
            <p><strong>Modelo:</strong> ${datos.cpu.nombre || 'N/A'}</p>
            <p><strong>Núcleos:</strong> ${datos.cpu.nucleos}</p>
            <p><strong>Hilos:</strong> ${datos.cpu.hilos}</p>
            <p><strong>Frecuencia:</strong> ${datos.cpu.frecuencia} MHz</p>
        `;
        
        // Temperaturas
        if (datos.temperaturas.length > 0) {
            document.getElementById('info-temperaturas').innerHTML = datos.temperaturas.map(temp => 
                `<p><strong>${temp.nombre}:</strong> ${temp.valor}°C</p>`
            ).join('');
        } else {
            document.getElementById('info-temperaturas').innerHTML = 
                '<p class="text-muted">No se pueden leer temperaturas (instala Open Hardware Monitor)</p>';
        }
        
        // Batería
        if (datos.bateria) {
            const estado = datos.bateria.conectado ? 'Conectado' : 'Desconectado';
            document.getElementById('info-bateria').innerHTML = `
                <p><strong>Nivel:</strong> ${datos.bateria.porcentaje}%</p>
                <p><strong>Estado:</strong> ${estado}</p>
                <div class="progress">
                    <div class="progress-bar ${datos.bateria.porcentaje > 50 ? 'bg-success' : 'bg-warning'}" 
                         style="width: ${datos.bateria.porcentaje}%"></div>
                </div>
            `;
        } else {
            document.getElementById('info-bateria').innerHTML = 
                '<p class="text-muted">No hay batería detectada (PC de escritorio)</p>';
        }
    } catch (error) {
        Swal.fire('Error', 'Error al cargar información', 'error');
    }
}

// ============= SERVICIOS =============
async function cargarServicios() {
    Swal.fire({
        title: 'Cargando servicios...',
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading()
    });
    
    try {
        const servicios = await eel.obtener_servicios()();
        const tabla = document.getElementById('tabla-servicios');
        
        Swal.close();
        
        tabla.innerHTML = servicios.map(serv => `
            <tr>
                <td><strong>${serv.display_name}</strong><br><small class="text-muted">${serv.nombre}</small></td>
                <td><span class="badge ${serv.estado === 'running' ? 'bg-success' : 'bg-secondary'}">${serv.estado}</span></td>
                <td>${serv.inicio}</td>
                <td>
                    <button class="btn btn-sm btn-success" onclick="controlarServicio('${serv.nombre}', 'iniciar')">
                        <i class="bi bi-play"></i>
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="controlarServicio('${serv.nombre}', 'detener')">
                        <i class="bi bi-stop"></i>
                    </button>
                </td>
            </tr>
        `).join('');
    } catch (error) {
        Swal.fire('Error', 'Error al cargar servicios', 'error');
    }
}

async function controlarServicio(nombre, accion) {
    try {
        const resultado = await eel.controlar_servicio(nombre, accion)();
        
        if (resultado.exito) {
            await Swal.fire('¡Éxito!', resultado.mensaje, 'success');
            await cargarServicios();
        } else {
            await Swal.fire('Error', resultado.mensaje, 'error');
        }
    } catch (error) {
        await Swal.fire('Error', 'Error al controlar servicio', 'error');
    }
}

// ============= LIMPIEZA =============
async function limpiarTemporales() {
    const result = await Swal.fire({
        title: '🗑️ Limpiar Archivos Temporales',
        text: '¿Deseas limpiar los archivos temporales?',
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Sí, limpiar'
    });

    if (!result.isConfirmed) return;

    Swal.fire({
        title: 'Limpiando...',
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading()
    });
    
    try {
        const resultado = await eel.limpiar_temporales()();
        
        if (resultado.exito) {
            await Swal.fire({
                title: '¡Limpieza Completada!',
                html: `${resultado.mensaje}<br><strong>Espacio liberado: ${resultado.espacio} MB</strong>`,
                icon: 'success'
            });
        } else {
            await Swal.fire('Advertencia', resultado.mensaje, 'warning');
        }
    } catch (error) {
        await Swal.fire('Error', 'Error al limpiar', 'error');
    }
}

async function vaciarPapelera() {
    const result = await Swal.fire({
        title: '¿Vaciar papelera?',
        text: 'Esta acción no se puede deshacer',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Sí, vaciar'
    });

    if (!result.isConfirmed) return;

    try {
        const resultado = await eel.vaciar_papelera()();
        
        if (resultado.exito) {
            await Swal.fire('¡Éxito!', resultado.mensaje, 'success');
        } else {
            await Swal.fire('Error', resultado.mensaje, 'error');
        }
    } catch (error) {
        await Swal.fire('Error', 'Error al vaciar papelera', 'error');
    }
}

async function limpiarNavegadores() {
    const result = await Swal.fire({
        title: '🌐 Limpiar Navegadores',
        text: 'Se limpiará la caché de Chrome, Edge y Firefox',
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Sí, limpiar'
    });

    if (!result.isConfirmed) return;

    Swal.fire({
        title: 'Limpiando navegadores...',
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading()
    });
    
    try {
        const resultado = await eel.limpiar_cache_navegadores()();
        
        if (resultado.exito) {
            await Swal.fire({
                title: '¡Éxito!',
                html: `${resultado.mensaje}<br><strong>Espacio liberado: ${resultado.espacio} MB</strong>`,
                icon: 'success'
            });
        } else {
            await Swal.fire('Advertencia', resultado.mensaje, 'warning');
        }
    } catch (error) {
        await Swal.fire('Error', 'Error al limpiar navegadores', 'error');
    }
}

// ============= OPTIMIZACIÓN =============
async function liberarMemoria() {
    Swal.fire({
        title: 'Liberando memoria...',
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading()
    });
    
    try {
        const resultado = await eel.liberar_memoria()();
        
        if (resultado.exito) {
            await Swal.fire('¡Éxito!', resultado.mensaje, 'success');
            await actualizarInfoSistema();
        } else {
            await Swal.fire('Error', resultado.mensaje, 'error');
        }
    } catch (error) {
        await Swal.fire('Error', 'Error al liberar memoria', 'error');
    }
}

// ============= APLICACIONES =============
async function cargarAplicaciones() {
    Swal.fire({
        title: 'Cargando aplicaciones...',
        text: 'Esto puede tardar unos segundos',
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading()
    });
    
    try {
        const aplicaciones = await eel.obtener_aplicaciones()();
        const tabla = document.getElementById('tabla-aplicaciones');
        
        Swal.close();
        
        tabla.innerHTML = aplicaciones.map(app => `
            <tr>
                <td><strong>${app.nombre}</strong></td>
                <td>${app.version}</td>
            </tr>
        `).join('');
    } catch (error) {
        Swal.fire('Error', 'Error al cargar aplicaciones', 'error');
    }
}

// ============= HERRAMIENTAS DE RED =============
async function cargarPuertos() {
    Swal.fire({
        title: 'Escaneando puertos...',
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading()
    });
    
    try {
        const puertos = await eel.obtener_puertos_abiertos()();
        const div = document.getElementById('lista-puertos');
        
        Swal.close();
        
        if (puertos.length === 0) {
            div.innerHTML = '<p class="text-muted">No hay puertos abiertos</p>';
            return;
        }
        
        div.innerHTML = `
            <table class="table table-sm">
                <thead><tr><th>Puerto</th><th>Proceso</th></tr></thead>
                <tbody>
                    ${puertos.map(p => `<tr><td>${p.puerto}</td><td>${p.proceso}</td></tr>`).join('')}
                </tbody>
            </table>
        `;
    } catch (error) {
        Swal.fire('Error', 'Error al escanear puertos', 'error');
    }
}

async function hacerPing() {
    const host = document.getElementById('input-ping').value;
    
    if (!host) {
        Swal.fire('Error', 'Ingresa un host', 'error');
        return;
    }
    
    Swal.fire({
        title: 'Haciendo ping...',
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading()
    });
    
    try {
        const resultado = await eel.hacer_ping(host)();
        
        Swal.close();
        
        if (resultado.exito) {
            document.getElementById('resultado-ping').textContent = resultado.resultado;
        } else {
            Swal.fire('Error', resultado.mensaje, 'error');
        }
    } catch (error) {
        Swal.fire('Error', 'Error al hacer ping', 'error');
    }
}

// ============= ENERGÍA =============
async function programarApagado() {
    const minutos = document.getElementById('minutos-apagado').value;
    
    const result = await Swal.fire({
        title: '¿Programar apagado?',
        text: `El sistema se apagará en ${minutos} minutos`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Sí, programar'
    });

    if (!result.isConfirmed) return;

    try {
        const resultado = await eel.programar_apagado(parseInt(minutos))();
        
        if (resultado.exito) {
            await Swal.fire('¡Programado!', resultado.mensaje, 'success');
        } else {
            await Swal.fire('Error', resultado.mensaje, 'error');
        }
    } catch (error) {
        await Swal.fire('Error', 'Error al programar apagado', 'error');
    }
}

async function cancelarApagado() {
    try {
        const resultado = await eel.cancelar_apagado()();
        
        if (resultado.exito) {
            await Swal.fire('¡Cancelado!', resultado.mensaje, 'success');
        } else {
            await Swal.fire('Error', resultado.mensaje, 'error');
        }
    } catch (error) {
        await Swal.fire('Error', 'Error al cancelar', 'error');
    }
}

// ============= INICIALIZACIÓN =============
window.addEventListener('DOMContentLoaded', () => {
    Swal.fire({
        title: '👋 ¡Bienvenido!',
        text: 'Administrador de Tareas PRO',
        icon: 'info',
        timer: 2000,
        showConfirmButton: false
    });

    verificarPermisos();
    actualizarProcesos();
    actualizarInfoSistema();
    
    setInterval(actualizarInfoSistema, 5000);
    setInterval(actualizarRed, 3000);
});
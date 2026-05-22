import { useEffect, useRef, useState } from 'react';
import { supabase } from './lib/supabaseClient.js';
import { VISUAL_LINES } from './data/genetics/geneticOptions.js';
import {
  getBlueSplitOptionsByVisualLine,
  getAllowedGeneticStates,
  getAllowedFactorStates,
  getDefaultGeneticStateForMutation,
  validateBirdGenetics,
  mutationIsRostral,
} from './utils/genetics/geneticRules.js';

const COLOR_BASE_OPTIONS = {
  green: [
    'Verde clásico',
    'Verde oscuro',
    'Oliva',
    'Gris verdoso',
    'Verde con factor violeta',
  ],
  blue: [
    'Azul clásico',
    'Azul cobalto',
    'Malva',
    'Gris azul',
    'Violeta azul',
    'Violeta cobalto',
    'Violeta malva',
  ],
  unknown: ['Desconocido'],
};

const FACTOR_LABELS = {
  no_aplica: '',
  factor_simple: 'factor simple',
  doble_factor: 'doble factor',
  desconocido: 'factor desconocido',
};

const crearFormInicial = () => ({
  id_ave: null,
  nombre: '',
  sexo: 'macho',
  tipo_marcaje: 'local_rk',
  marcaje_codigo: '',
  origen: 'criado_aqui',

  linea_visual: 'green',
  color_base: 'Verde clásico',
  estado_linea_azul: 'unknown',

  nacimiento_dia: '',
  nacimiento_mes: '',
  nacimiento_anio: new Date().getFullYear(),
  precision_fecha_nacimiento: 'exacta',
  observaciones: '',
});

const crearMutacionAveInicial = () => ({
  id_mutacion: '',
  estado_genetico: 'visible',
  factor_estado: 'no_aplica',
  probabilidad: '',
  nivel_confirmacion: 'no_especificado',
  fuente_evidencia: '',
  observaciones: '',
});

function obtenerOpcionesColorBase(lineaVisual) {
  return COLOR_BASE_OPTIONS[lineaVisual] || COLOR_BASE_OPTIONS.unknown;
}

function obtenerColorBaseDefault(lineaVisual) {
  return obtenerOpcionesColorBase(lineaVisual)[0] || 'Desconocido';
}

function obtenerNombreMutacion(mutacion) {
  return (
    mutacion?.nombre ||
    mutacion?.nameEs ||
    mutacion?.name_es ||
    mutacion?.nombre_es ||
    mutacion?.name ||
    ''
  );
}

function App() {
  const [session, setSession] = useState(null);
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');

  const [aves, setAves] = useState([]);
  const [mutaciones, setMutaciones] = useState([]);

  const [mensaje, setMensaje] = useState('');
  const [modoEdicion, setModoEdicion] = useState(false);

  const [formAve, setFormAve] = useState(crearFormInicial());
  const [mutacionesAve, setMutacionesAve] = useState([
    crearMutacionAveInicial(),
  ]);

  const [guardando, setGuardando] = useState(false);
  const [eliminandoId, setEliminandoId] = useState(null);
  const guardandoRef = useRef(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, sessionActual) => {
        setSession(sessionActual);
      }
    );

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (session) {
      cargarAves();
      cargarMutaciones();
    }
  }, [session]);

  async function iniciarSesion(e) {
    e.preventDefault();
    setMensaje('');

    const { error } = await supabase.auth.signInWithPassword({
      email: correo,
      password,
    });

    if (error) {
      setMensaje('Error al iniciar sesión: ' + error.message);
      return;
    }

    setMensaje('Sesión iniciada correctamente.');
  }

  async function cerrarSesion() {
    await supabase.auth.signOut();
    setAves([]);
    setMutaciones([]);
    setCorreo('');
    setPassword('');
    limpiarFormulario();
    setMensaje('Sesión cerrada.');
  }

  async function cargarAves() {
    setMensaje('');

    const { data, error } = await supabase
      .from('vw_aves_resumen')
      .select('*')
      .order('fecha_creacion', { ascending: false });

    if (error) {
      setMensaje('Error al cargar aves: ' + error.message);
      return;
    }

    setAves(data || []);
  }

  async function cargarMutaciones() {
    const { data, error } = await supabase
      .from('mutacion')
      .select('*')
      .eq('activa', true)
      .order('nombre', { ascending: true });

    if (error) {
      setMensaje('Error al cargar catálogo de mutaciones: ' + error.message);
      return;
    }

    setMutaciones(data || []);
  }

  function obtenerMutacionPorId(idMutacion) {
    return mutaciones.find((m) => String(m.id_mutacion) === String(idMutacion));
  }

  function obtenerMutacionesPermitidasPorLinea() {
    if (formAve.linea_visual === 'blue') {
      return mutaciones;
    }

    return mutaciones.filter((mutacion) => !mutationIsRostral(mutacion));
  }

  function actualizarFormulario(campo, valor) {
    if (campo === 'linea_visual') {
      if (valor !== 'blue') {
        setMutacionesAve((mutacionesActuales) => {
          const filtradas = mutacionesActuales.filter((item) => {
            if (!item.id_mutacion) return true;

            const mutacion = obtenerMutacionPorId(item.id_mutacion);
            return !mutationIsRostral(mutacion);
          });

          return filtradas.length > 0 ? filtradas : [crearMutacionAveInicial()];
        });
      }

      setFormAve((actual) => ({
        ...actual,
        linea_visual: valor,
        color_base: obtenerColorBaseDefault(valor),
        estado_linea_azul: valor === 'blue' ? 'not_applicable' : 'unknown',
      }));

      return;
    }

    setFormAve((actual) => ({
      ...actual,
      [campo]: valor,
    }));
  }

  function actualizarMutacionAve(index, campo, valor) {
    setMutacionesAve((actual) =>
      actual.map((item, i) => {
        if (i !== index) return item;

        const actualizado = {
          ...item,
          [campo]: valor,
        };

        if (campo === 'id_mutacion') {
          const mutacionNueva = obtenerMutacionPorId(valor);

          if (
            mutacionNueva &&
            mutationIsRostral(mutacionNueva) &&
            formAve.linea_visual !== 'blue'
          ) {
            setMensaje(
              'La mutación rostral/cara amarilla solo aplica para aves de línea azul.'
            );

            return {
              ...item,
              id_mutacion: '',
              estado_genetico: 'visible',
              factor_estado: 'no_aplica',
              probabilidad: '',
              nivel_confirmacion: 'no_especificado',
              fuente_evidencia: '',
              observaciones: '',
            };
          }

          actualizado.estado_genetico = getDefaultGeneticStateForMutation(
            mutacionNueva,
            {
              visualLine: formAve.linea_visual,
              sex: formAve.sexo,
            }
          );
          actualizado.factor_estado = 'no_aplica';
          actualizado.probabilidad = '';
          actualizado.nivel_confirmacion = 'no_especificado';
          actualizado.fuente_evidencia = '';
          actualizado.observaciones = '';
        }

        if (campo === 'estado_genetico') {
          if (valor !== 'posible_portador') {
            actualizado.probabilidad = '';
          }

          if (valor !== 'visible') {
            actualizado.factor_estado = 'no_aplica';
          }
        }

        return actualizado;
      })
    );
  }

  function agregarMutacionAve() {
    setMutacionesAve((actual) => [...actual, crearMutacionAveInicial()]);
  }

  function eliminarMutacionAve(index) {
    setMutacionesAve((actual) => {
      if (actual.length === 1) {
        return [crearMutacionAveInicial()];
      }

      return actual.filter((_, i) => i !== index);
    });
  }

  function valorEnteroONull(valor) {
    if (valor === '' || valor === null || valor === undefined) return null;
    return Number(valor);
  }

  function valorDecimalONull(valor) {
    if (valor === '' || valor === null || valor === undefined) return null;
    return Number(valor);
  }

  function limpiarFormulario() {
    setModoEdicion(false);
    setFormAve(crearFormInicial());
    setMutacionesAve([crearMutacionAveInicial()]);
  }

  function obtenerResultadoValidacionGenetica() {
    return validateBirdGenetics({
      visualLine: formAve.linea_visual,
      blueSplitStatus: formAve.estado_linea_azul,
      sex: formAve.sexo,
      mutationRows: mutacionesAve,
      mutationsCatalog: mutaciones,
    });
  }

  function validarFormularioAve() {
    if (!formAve.nombre.trim()) {
      return 'Debe capturar el nombre o referencia del ave.';
    }

    if (
      formAve.precision_fecha_nacimiento !== 'desconocida' &&
      !formAve.nacimiento_anio
    ) {
      return 'Debe capturar al menos el año de nacimiento.';
    }

    if (
      ['local_rk', 'externo', 'personalizado'].includes(formAve.tipo_marcaje) &&
      !formAve.marcaje_codigo.trim()
    ) {
      return 'Debe capturar el código o nomenclatura del anillo/marcaje.';
    }

    if (
      formAve.tipo_marcaje === 'local_rk' &&
      !/^RK\s\d{3}\s\d{2}$/i.test(formAve.marcaje_codigo.trim())
    ) {
      return 'El marcaje local RK debe tener el formato RK 001 26.';
    }

    const validacionGenetica = obtenerResultadoValidacionGenetica();

    if (!validacionGenetica.isValid) {
      return validacionGenetica.errors[0];
    }

    return null;
  }

  function confirmarAdvertenciasGeneticas() {
    const validacionGenetica = obtenerResultadoValidacionGenetica();

    if (validacionGenetica.warnings.length === 0) return true;

    return window.confirm(
      'Advertencias genéticas:\n\n' +
        validacionGenetica.warnings.join('\n\n') +
        '\n\n¿Desea continuar de todas formas?'
    );
  }

  function construirNombreGeneticoGenerado() {
    const partes = [];

    if (formAve.color_base) {
      partes.push(formAve.color_base);
    }

    const mutacionesVisibles = mutacionesAve.filter(
      (item) => item.id_mutacion && item.estado_genetico === 'visible'
    );

    for (const item of mutacionesVisibles) {
      const mutacion = obtenerMutacionPorId(item.id_mutacion);

      if (!mutacion) continue;

      partes.push(obtenerNombreMutacion(mutacion));

      const factor = FACTOR_LABELS[item.factor_estado];

      if (factor) {
        partes.push(factor);
      }
    }

    if (formAve.linea_visual === 'green') {
      if (formAve.estado_linea_azul === 'split_blue_confirmed') {
        partes.push('split azul');
      }

      if (formAve.estado_linea_azul === 'possible_split_blue') {
        partes.push('posible split azul');
      }
    }

    return partes.filter(Boolean).join(' ');
  }

  async function obtenerCriaderoLocalId() {
    const { data: criadero, error } = await supabase
      .from('criadero')
      .select('id_criadero')
      .eq('es_local', true)
      .limit(1)
      .maybeSingle();

    if (error) {
      throw new Error('Error al obtener criadero local: ' + error.message);
    }

    return criadero?.id_criadero || null;
  }

  async function construirDatosAve() {
    let idCriaderoLocal = null;

    if (formAve.tipo_marcaje === 'local_rk') {
      idCriaderoLocal = await obtenerCriaderoLocalId();
    }

    return {
      nombre: formAve.nombre.trim(),
      sexo: formAve.sexo,
      estado_ave: 'vivo',
      tipo_marcaje: formAve.tipo_marcaje,
      origen: formAve.origen,
      id_criadero: idCriaderoLocal,
      marcaje_codigo: ['local_rk', 'externo', 'personalizado'].includes(
        formAve.tipo_marcaje
      )
        ? formAve.marcaje_codigo.trim().toUpperCase().replace(/\s+/g, ' ')
        : null,

      linea_visual: formAve.linea_visual,
      color_base: formAve.color_base,
      estado_linea_azul:
        formAve.linea_visual === 'blue'
          ? 'not_applicable'
          : formAve.estado_linea_azul,
      nombre_genetico_generado: construirNombreGeneticoGenerado(),

      nacimiento_dia:
        formAve.precision_fecha_nacimiento === 'exacta'
          ? valorEnteroONull(formAve.nacimiento_dia)
          : null,
      nacimiento_mes:
        formAve.precision_fecha_nacimiento === 'exacta' ||
        formAve.precision_fecha_nacimiento === 'mes_anio'
          ? valorEnteroONull(formAve.nacimiento_mes)
          : null,
      nacimiento_anio:
        formAve.precision_fecha_nacimiento === 'desconocida'
          ? null
          : valorEnteroONull(formAve.nacimiento_anio),
      precision_fecha_nacimiento: formAve.precision_fecha_nacimiento,
      observaciones: formAve.observaciones.trim() || null,
    };
  }

  function construirRegistrosMutacion(idAve) {
    const mutacionesValidas = mutacionesAve.filter((m) => m.id_mutacion);

    return mutacionesValidas.map((m) => ({
      id_ave: idAve,
      id_mutacion: m.id_mutacion,
      estado_genetico: m.estado_genetico,
      factor_estado:
        m.estado_genetico === 'visible' ? m.factor_estado : 'no_aplica',
      probabilidad:
        m.estado_genetico === 'posible_portador'
          ? valorDecimalONull(m.probabilidad)
          : null,
      nivel_confirmacion: m.nivel_confirmacion || 'no_especificado',
      fuente_evidencia: m.fuente_evidencia.trim() || null,
      observaciones: m.observaciones.trim() || null,
    }));
  }

  async function registrarAve(e) {
    e.preventDefault();

    if (guardandoRef.current) return;

    guardandoRef.current = true;
    setGuardando(true);
    setMensaje('');

    const errorFormulario = validarFormularioAve();

    if (errorFormulario) {
      setMensaje(errorFormulario);
      guardandoRef.current = false;
      setGuardando(false);
      return;
    }

    if (!confirmarAdvertenciasGeneticas()) {
      guardandoRef.current = false;
      setGuardando(false);
      return;
    }

    try {
      const nuevaAve = await construirDatosAve();

      const { data: aveCreada, error } = await supabase
        .from('ave')
        .insert(nuevaAve)
        .select('id_ave')
        .single();

      if (error) {
        setMensaje('Error al registrar ave: ' + error.message);
        return;
      }

      const registrosMutacion = construirRegistrosMutacion(aveCreada.id_ave);

      if (registrosMutacion.length > 0) {
        const { error: errorMutacion } = await supabase
          .from('ave_mutacion')
          .insert(registrosMutacion);

        if (errorMutacion) {
          setMensaje(
            'El ave se registró, pero hubo un error al guardar sus mutaciones: ' +
              errorMutacion.message
          );
          await cargarAves();
          return;
        }
      }

      limpiarFormulario();
      await cargarAves();
      setMensaje('Ave registrada correctamente.');
    } catch (error) {
      setMensaje(error.message);
    } finally {
      guardandoRef.current = false;
      setGuardando(false);
    }
  }

  async function cargarAveParaEditar(idAve) {
    setMensaje('');

    const { data: ave, error } = await supabase
      .from('ave')
      .select('*')
      .eq('id_ave', idAve)
      .single();

    if (error) {
      setMensaje('Error al cargar ave para editar: ' + error.message);
      return;
    }

    const { data: mutacionesRegistradas, error: errorMutaciones } =
      await supabase.from('ave_mutacion').select('*').eq('id_ave', idAve);

    if (errorMutaciones) {
      setMensaje(
        'Error al cargar mutaciones del ave: ' + errorMutaciones.message
      );
      return;
    }

    const lineaVisual = ave.linea_visual || 'unknown';

    setFormAve({
      id_ave: ave.id_ave,
      nombre: ave.nombre || '',
      sexo: ave.sexo || 'desconocido',
      tipo_marcaje: ave.tipo_marcaje || 'sin_marcaje',
      marcaje_codigo: ave.marcaje_codigo || '',
      origen: ave.origen || 'desconocido',

      linea_visual: lineaVisual,
      color_base: ave.color_base || obtenerColorBaseDefault(lineaVisual),
      estado_linea_azul:
        lineaVisual === 'blue'
          ? 'not_applicable'
          : ave.estado_linea_azul || 'unknown',

      nacimiento_dia: ave.nacimiento_dia || '',
      nacimiento_mes: ave.nacimiento_mes || '',
      nacimiento_anio: ave.nacimiento_anio || '',
      precision_fecha_nacimiento:
        ave.precision_fecha_nacimiento || 'desconocida',
      observaciones: ave.observaciones || '',
    });

    if (mutacionesRegistradas && mutacionesRegistradas.length > 0) {
      setMutacionesAve(
        mutacionesRegistradas.map((m) => ({
          id_mutacion: m.id_mutacion || '',
          estado_genetico: m.estado_genetico || 'visible',
          factor_estado: m.factor_estado || 'no_aplica',
          probabilidad: m.probabilidad ?? '',
          nivel_confirmacion: m.nivel_confirmacion || 'no_especificado',
          fuente_evidencia: m.fuente_evidencia || '',
          observaciones: m.observaciones || '',
        }))
      );
    } else {
      setMutacionesAve([crearMutacionAveInicial()]);
    }

    setModoEdicion(true);

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  }

  async function guardarCambiosAve(e) {
    e.preventDefault();

    if (guardandoRef.current) return;

    if (!formAve.id_ave) {
      setMensaje('No hay un ave seleccionada para editar.');
      return;
    }

    setMensaje('');

    const errorFormulario = validarFormularioAve();

    if (errorFormulario) {
      setMensaje(errorFormulario);
      return;
    }

    if (!confirmarAdvertenciasGeneticas()) {
      return;
    }

    const confirmar = window.confirm(
      'Está por modificar los datos de esta ave.\n\n' +
        'Este cambio puede afectar genealogía, genética, filtros, reportes, consanguinidad y registros reproductivos.\n\n' +
        '¿Desea aplicar los cambios?'
    );

    if (!confirmar) {
      return;
    }

    guardandoRef.current = true;
    setGuardando(true);

    try {
      const datosAve = await construirDatosAve();

      const { error } = await supabase
        .from('ave')
        .update(datosAve)
        .eq('id_ave', formAve.id_ave);

      if (error) {
        setMensaje('Error al actualizar ave: ' + error.message);
        return;
      }

      const { error: errorEliminarMutaciones } = await supabase
        .from('ave_mutacion')
        .delete()
        .eq('id_ave', formAve.id_ave);

      if (errorEliminarMutaciones) {
        setMensaje(
          'El ave se actualizó, pero hubo un error al reemplazar sus mutaciones: ' +
            errorEliminarMutaciones.message
        );
        return;
      }

      const registrosMutacion = construirRegistrosMutacion(formAve.id_ave);

      if (registrosMutacion.length > 0) {
        const { error: errorInsertarMutaciones } = await supabase
          .from('ave_mutacion')
          .insert(registrosMutacion);

        if (errorInsertarMutaciones) {
          setMensaje(
            'El ave se actualizó, pero hubo un error al guardar sus nuevas mutaciones: ' +
              errorInsertarMutaciones.message
          );
          return;
        }
      }

      limpiarFormulario();
      await cargarAves();
      setMensaje('Ave actualizada correctamente.');
    } catch (error) {
      setMensaje(error.message);
    } finally {
      guardandoRef.current = false;
      setGuardando(false);
    }
  }

  async function eliminarAve(ave) {
    if (eliminandoId) return;

    const identificador =
      ave.identificador || ave.marcaje_codigo || ave.nombre || 'ave seleccionada';

    const primeraConfirmacion = window.confirm(
      `Está por eliminar el ave:\n\n${identificador}\n\n` +
        'Esta acción puede afectar registros de mutaciones, genealogía, reproducción, nidos, huevos, reportes y filtros.\n\n' +
        'Si el ave está vinculada a registros importantes, la base de datos puede bloquear la eliminación.\n\n' +
        '¿Desea continuar?'
    );

    if (!primeraConfirmacion) {
      return;
    }

    const segundaConfirmacion = window.prompt(
      'Segunda verificación de seguridad.\n\n' +
        `Para eliminar el ave "${identificador}", escriba exactamente:\n\n` +
        'ELIMINAR'
    );

    if (segundaConfirmacion !== 'ELIMINAR') {
      setMensaje('Eliminación cancelada. La confirmación escrita no coincide.');
      return;
    }

    setEliminandoId(ave.id_ave);
    setMensaje('');

    try {
      const { error } = await supabase
        .from('ave')
        .delete()
        .eq('id_ave', ave.id_ave);

      if (error) {
        setMensaje(
          'No se pudo eliminar el ave: ' +
            error.message +
            '. Si el ave está relacionada con nidos, crías, nodrizaje o reproducción, primero deberá corregirse o desvincularse esa información.'
        );
        return;
      }

      if (formAve.id_ave === ave.id_ave) {
        limpiarFormulario();
      }

      await cargarAves();
      setMensaje('Ave eliminada correctamente.');
    } catch (error) {
      setMensaje('Error al eliminar ave: ' + error.message);
    } finally {
      setEliminandoId(null);
    }
  }

  function cancelarEdicion() {
    limpiarFormulario();
    setMensaje('Edición cancelada.');
  }

  const nombreGeneticoPreview = construirNombreGeneticoGenerado();

  if (!session) {
    return (
      <main style={styles.page}>
        <section style={styles.card}>
          <h1 style={styles.title}>BudgieApp</h1>
          <p style={styles.subtitle}>Inicio de sesión del administrador</p>

          <form onSubmit={iniciarSesion} style={styles.form}>
            <input
              type="email"
              placeholder="Correo"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              style={styles.input}
            />

            <input
              type="password"
              placeholder="Contraseña"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={styles.input}
            />

            <button type="submit" style={styles.primaryButton}>
              Iniciar sesión
            </button>
          </form>

          {mensaje && <p style={styles.message}>{mensaje}</p>}
        </section>
      </main>
    );
  }

  return (
    <main style={styles.page}>
      <section style={styles.dashboard}>
        <header style={styles.header}>
          <div>
            <h1 style={styles.title}>BudgieApp</h1>
            <p style={styles.subtitle}>
              Administrador conectado: {session.user.email}
            </p>
          </div>

          <button onClick={cerrarSesion} style={styles.secondaryButton}>
            Cerrar sesión
          </button>
        </header>

        {mensaje && <p style={styles.message}>{mensaje}</p>}

        <section style={styles.panel}>
          <h2 style={styles.sectionTitle}>
            {modoEdicion ? 'Editar ave' : 'Registrar ave'}
          </h2>

          <form
            onSubmit={modoEdicion ? guardarCambiosAve : registrarAve}
            style={styles.formBlock}
          >
            <h3 style={styles.subsectionTitle}>Datos básicos</h3>

            <div style={styles.gridForm}>
              <label style={styles.label}>
                Nombre o referencia
                <input
                  type="text"
                  value={formAve.nombre}
                  onChange={(e) => actualizarFormulario('nombre', e.target.value)}
                  style={styles.input}
                  placeholder="Ej. Arcoíris Supra"
                  disabled={guardando}
                />
              </label>

              <label style={styles.label}>
                Sexo
                <select
                  value={formAve.sexo}
                  onChange={(e) => actualizarFormulario('sexo', e.target.value)}
                  style={styles.input}
                  disabled={guardando}
                >
                  <option value="macho">Macho</option>
                  <option value="hembra">Hembra</option>
                  <option value="desconocido">Desconocido</option>
                </select>
              </label>

              <label style={styles.label}>
                Tipo de marcaje
                <select
                  value={formAve.tipo_marcaje}
                  onChange={(e) =>
                    actualizarFormulario('tipo_marcaje', e.target.value)
                  }
                  style={styles.input}
                  disabled={guardando}
                >
                  <option value="local_rk">Local RK</option>
                  <option value="externo">Externo</option>
                  <option value="personalizado">Personalizado</option>
                  <option value="sin_marcaje">Sin marcaje</option>
                </select>
              </label>

              <label style={styles.label}>
                Origen
                <select
                  value={formAve.origen}
                  onChange={(e) => actualizarFormulario('origen', e.target.value)}
                  style={styles.input}
                  disabled={guardando}
                >
                  <option value="criado_aqui">Criado aquí</option>
                  <option value="externo">Externo</option>
                  <option value="desconocido">Desconocido</option>
                </select>
              </label>

              {['local_rk', 'externo', 'personalizado'].includes(
                formAve.tipo_marcaje
              ) && (
                <label style={styles.label}>
                  Código de anillo / marcaje
                  <input
                    type="text"
                    value={formAve.marcaje_codigo}
                    onChange={(e) =>
                      actualizarFormulario('marcaje_codigo', e.target.value)
                    }
                    style={styles.input}
                    placeholder={
                      formAve.tipo_marcaje === 'local_rk'
                        ? 'Ej. RK 001 26'
                        : 'Ej. CHP 047 25'
                    }
                    disabled={guardando}
                  />
                </label>
              )}

              <label style={styles.label}>
                Precisión de nacimiento
                <select
                  value={formAve.precision_fecha_nacimiento}
                  onChange={(e) =>
                    actualizarFormulario(
                      'precision_fecha_nacimiento',
                      e.target.value
                    )
                  }
                  style={styles.input}
                  disabled={guardando}
                >
                  <option value="exacta">Fecha exacta</option>
                  <option value="mes_anio">Mes y año</option>
                  <option value="anio">Solo año</option>
                  <option value="posible">Fecha posible / estimada</option>
                  <option value="desconocida">Desconocida</option>
                </select>
              </label>

              {formAve.precision_fecha_nacimiento === 'exacta' && (
                <label style={styles.label}>
                  Día
                  <input
                    type="number"
                    min="1"
                    max="31"
                    value={formAve.nacimiento_dia}
                    onChange={(e) =>
                      actualizarFormulario('nacimiento_dia', e.target.value)
                    }
                    style={styles.input}
                    disabled={guardando}
                  />
                </label>
              )}

              {(formAve.precision_fecha_nacimiento === 'exacta' ||
                formAve.precision_fecha_nacimiento === 'mes_anio') && (
                <label style={styles.label}>
                  Mes
                  <input
                    type="number"
                    min="1"
                    max="12"
                    value={formAve.nacimiento_mes}
                    onChange={(e) =>
                      actualizarFormulario('nacimiento_mes', e.target.value)
                    }
                    style={styles.input}
                    disabled={guardando}
                  />
                </label>
              )}

              {formAve.precision_fecha_nacimiento !== 'desconocida' && (
                <label style={styles.label}>
                  Año
                  <input
                    type="number"
                    min="1900"
                    max="2100"
                    value={formAve.nacimiento_anio}
                    onChange={(e) =>
                      actualizarFormulario('nacimiento_anio', e.target.value)
                    }
                    style={styles.input}
                    disabled={guardando}
                  />
                </label>
              )}

              <label style={{ ...styles.label, gridColumn: '1 / -1' }}>
                Observaciones
                <textarea
                  value={formAve.observaciones}
                  onChange={(e) =>
                    actualizarFormulario('observaciones', e.target.value)
                  }
                  style={styles.textarea}
                  placeholder="Notas del ave, procedencia, identificación, etc."
                  disabled={guardando}
                />
              </label>
            </div>

            <h3 style={styles.subsectionTitle}>Datos genéticos base</h3>

            <p style={styles.helpText}>
              La línea verde/azul se maneja por separado para evitar errores
              genéticos. Un ave verde puede ser split azul; un ave azul no puede
              ser split verde ni portadora de azul porque ya expresa la línea azul.
              La mutación rostral/cara amarilla solo aplica a aves de línea azul.
            </p>

            <div style={styles.gridForm}>
              <label style={styles.label}>
                Línea visual
                <select
                  value={formAve.linea_visual}
                  onChange={(e) =>
                    actualizarFormulario('linea_visual', e.target.value)
                  }
                  style={styles.input}
                  disabled={guardando}
                >
                  {VISUAL_LINES.map((linea) => (
                    <option key={linea.value} value={linea.value}>
                      {linea.label}
                    </option>
                  ))}
                </select>
              </label>

              <label style={styles.label}>
                Color base
                <select
                  value={formAve.color_base}
                  onChange={(e) =>
                    actualizarFormulario('color_base', e.target.value)
                  }
                  style={styles.input}
                  disabled={guardando}
                >
                  {obtenerOpcionesColorBase(formAve.linea_visual).map((color) => (
                    <option key={color} value={color}>
                      {color}
                    </option>
                  ))}
                </select>
              </label>

              <label style={styles.label}>
                Estado respecto a línea azul
                <select
                  value={formAve.estado_linea_azul}
                  onChange={(e) =>
                    actualizarFormulario('estado_linea_azul', e.target.value)
                  }
                  style={styles.input}
                  disabled={guardando || formAve.linea_visual === 'blue'}
                >
                  {getBlueSplitOptionsByVisualLine(formAve.linea_visual).map(
                    (opcion) => (
                      <option key={opcion.value} value={opcion.value}>
                        {opcion.label}
                      </option>
                    )
                  )}
                </select>
              </label>

              <div style={{ ...styles.previewBox, gridColumn: '1 / -1' }}>
                <strong>Nombre genético generado:</strong>
                <span>{nombreGeneticoPreview || 'Sin datos genéticos'}</span>
              </div>
            </div>

            <h3 style={styles.subsectionTitle}>Mutaciones adicionales</h3>

            <p style={styles.helpText}>
              El nombre o referencia no define la genética del ave. Selecciona
              aquí sus mutaciones visibles, portadores, posibles portadores y
              factores. Cada mutación conserva su propio estado genético,
              confirmación, fuente y observaciones.
            </p>

            {mutacionesAve.map((item, index) => {
              const mutacionSeleccionada = obtenerMutacionPorId(item.id_mutacion);

              const estadosPermitidos = getAllowedGeneticStates(
                mutacionSeleccionada,
                {
                  visualLine: formAve.linea_visual,
                  sex: formAve.sexo,
                }
              );

              const factoresPermitidos = getAllowedFactorStates(
                mutacionSeleccionada,
                item.estado_genetico
              );

              return (
                <div key={index} style={styles.geneticRow}>
                  <label style={styles.label}>
                    Mutación
                    <select
                      value={item.id_mutacion}
                      onChange={(e) =>
                        actualizarMutacionAve(
                          index,
                          'id_mutacion',
                          e.target.value
                        )
                      }
                      style={styles.input}
                      disabled={guardando}
                    >
                      <option value="">Sin seleccionar</option>
                      {obtenerMutacionesPermitidasPorLinea().map((mutacion) => (
                        <option
                          key={mutacion.id_mutacion}
                          value={mutacion.id_mutacion}
                        >
                          {mutacion.nombre}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label style={styles.label}>
                    Estado genético
                    <select
                      value={item.estado_genetico}
                      onChange={(e) =>
                        actualizarMutacionAve(
                          index,
                          'estado_genetico',
                          e.target.value
                        )
                      }
                      style={styles.input}
                      disabled={!item.id_mutacion || guardando}
                    >
                      {estadosPermitidos.map((estado) => (
                        <option key={estado.value} value={estado.value}>
                          {estado.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label style={styles.label}>
                    Factor
                    <select
                      value={item.factor_estado}
                      onChange={(e) =>
                        actualizarMutacionAve(
                          index,
                          'factor_estado',
                          e.target.value
                        )
                      }
                      style={styles.input}
                      disabled={
                        !item.id_mutacion ||
                        item.estado_genetico !== 'visible' ||
                        guardando
                      }
                    >
                      {factoresPermitidos.map((factor) => (
                        <option key={factor.value} value={factor.value}>
                          {factor.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  {item.estado_genetico === 'posible_portador' && (
                    <label style={styles.label}>
                      Probabilidad %
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={item.probabilidad}
                        onChange={(e) =>
                          actualizarMutacionAve(
                            index,
                            'probabilidad',
                            e.target.value
                          )
                        }
                        style={styles.input}
                        placeholder="Ej. 50"
                        disabled={guardando}
                      />
                    </label>
                  )}

                  <label style={styles.label}>
                    Nivel de confirmación
                    <select
                      value={item.nivel_confirmacion}
                      onChange={(e) =>
                        actualizarMutacionAve(
                          index,
                          'nivel_confirmacion',
                          e.target.value
                        )
                      }
                      style={styles.input}
                      disabled={!item.id_mutacion || guardando}
                    >
                      <option value="no_especificado">No especificado</option>
                      <option value="visual">Visual</option>
                      <option value="genealogia">Por genealogía</option>
                      <option value="cria">Por resultados de cría</option>
                      <option value="criador">Informado por criador</option>
                      <option value="manual">Confirmación manual</option>
                    </select>
                  </label>

                  <label style={styles.label}>
                    Fuente / evidencia
                    <input
                      type="text"
                      value={item.fuente_evidencia}
                      onChange={(e) =>
                        actualizarMutacionAve(
                          index,
                          'fuente_evidencia',
                          e.target.value
                        )
                      }
                      style={styles.input}
                      placeholder="Ej. criador, genealogía, observación..."
                      disabled={!item.id_mutacion || guardando}
                    />
                  </label>

                  <label style={{ ...styles.label, gridColumn: '1 / -1' }}>
                    Observaciones genéticas
                    <textarea
                      value={item.observaciones}
                      onChange={(e) =>
                        actualizarMutacionAve(
                          index,
                          'observaciones',
                          e.target.value
                        )
                      }
                      style={styles.textareaSmall}
                      placeholder="Notas sobre esta mutación, factor o posible portador..."
                      disabled={!item.id_mutacion || guardando}
                    />
                  </label>

                  <div style={{ gridColumn: '1 / -1' }}>
                    <button
                      type="button"
                      onClick={() => eliminarMutacionAve(index)}
                      style={styles.dangerButton}
                      disabled={guardando}
                    >
                      Eliminar mutación
                    </button>
                  </div>
                </div>
              );
            })}

            <button
              type="button"
              onClick={agregarMutacionAve}
              style={styles.secondaryButton}
              disabled={guardando}
            >
              Agregar otra mutación
            </button>

            <div style={styles.actions}>
              <button
                type="submit"
                style={styles.primaryButton}
                disabled={guardando}
              >
                {guardando
                  ? 'Guardando...'
                  : modoEdicion
                    ? 'Guardar cambios'
                    : 'Registrar ave'}
              </button>

              <button
                type="button"
                onClick={cargarAves}
                style={{ ...styles.secondaryButton, marginLeft: 10 }}
                disabled={guardando}
              >
                Recargar lista
              </button>

              {modoEdicion && (
                <button
                  type="button"
                  onClick={cancelarEdicion}
                  style={{ ...styles.secondaryButton, marginLeft: 10 }}
                  disabled={guardando}
                >
                  Cancelar edición
                </button>
              )}
            </div>
          </form>
        </section>

        <section style={styles.panel}>
          <h2 style={styles.sectionTitle}>Aves registradas</h2>

          {aves.length === 0 ? (
            <p style={styles.empty}>No hay aves registradas todavía.</p>
          ) : (
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Identificador</th>
                  <th style={styles.th}>Nombre</th>
                  <th style={styles.th}>Sexo</th>
                  <th style={styles.th}>Línea</th>
                  <th style={styles.th}>Nombre genético</th>
                  <th style={styles.th}>Estado</th>
                  <th style={styles.th}>Nacimiento</th>
                  <th style={styles.th}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {aves.map((ave) => (
                  <tr key={ave.id_ave}>
                    <td style={styles.td}>{ave.identificador}</td>
                    <td style={styles.td}>{ave.nombre}</td>
                    <td style={styles.td}>{ave.sexo}</td>
                    <td style={styles.td}>
                      {ave.linea_visual === 'green'
                        ? 'Línea verde'
                        : ave.linea_visual === 'blue'
                          ? 'Línea azul'
                          : 'Sin dato'}
                    </td>
                    <td style={styles.td}>
                      {ave.nombre_genetico_generado ||
                        ave.color_base ||
                        'Sin dato'}
                    </td>
                    <td style={styles.td}>{ave.estado_ave}</td>
                    <td style={styles.td}>
                      {ave.precision_fecha_nacimiento === 'exacta'
                        ? `${ave.nacimiento_dia}/${ave.nacimiento_mes}/${ave.nacimiento_anio}`
                        : ave.nacimiento_anio || 'Sin dato'}
                    </td>
                    <td style={styles.td}>
                      <button
                        type="button"
                        onClick={() => cargarAveParaEditar(ave.id_ave)}
                        style={styles.smallButton}
                        disabled={guardando || eliminandoId === ave.id_ave}
                      >
                        Editar
                      </button>

                      <button
                        type="button"
                        onClick={() => eliminarAve(ave)}
                        style={{ ...styles.smallDangerButton, marginLeft: 8 }}
                        disabled={guardando || eliminandoId === ave.id_ave}
                      >
                        {eliminandoId === ave.id_ave
                          ? 'Eliminando...'
                          : 'Eliminar'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </section>
    </main>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    background: '#f4f7f2',
    fontFamily: 'Arial, sans-serif',
    padding: 24,
    boxSizing: 'border-box',
  },
  card: {
    maxWidth: 420,
    margin: '80px auto',
    background: 'white',
    padding: 28,
    borderRadius: 18,
    boxShadow: '0 10px 30px rgba(0,0,0,0.08)',
  },
  dashboard: {
    maxWidth: 1280,
    margin: '40px auto',
    background: 'white',
    padding: 28,
    borderRadius: 18,
    boxShadow: '0 10px 30px rgba(0,0,0,0.08)',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 20,
  },
  title: {
    margin: 0,
    color: '#254d32',
    fontSize: 34,
  },
  subtitle: {
    color: '#66736a',
    marginTop: 8,
  },
  panel: {
    marginTop: 28,
    padding: 20,
    background: '#f9fbf8',
    border: '1px solid #e3ebe5',
    borderRadius: 16,
  },
  sectionTitle: {
    marginTop: 0,
    color: '#254d32',
  },
  subsectionTitle: {
    color: '#254d32',
    margin: '18px 0 10px',
    fontSize: 22,
  },
  helpText: {
    color: '#66736a',
    marginBottom: 14,
    lineHeight: 1.5,
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
    marginTop: 20,
  },
  formBlock: {
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
  },
  gridForm: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: 14,
  },
  geneticRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: 14,
    padding: 16,
    border: '1px solid #dbe6de',
    borderRadius: 14,
    background: 'white',
  },
  label: {
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
    color: '#254d32',
    fontWeight: 'bold',
  },
  input: {
    padding: 12,
    borderRadius: 10,
    border: '1px solid #cfd8d1',
    fontSize: 16,
    background: 'white',
    color: '#1f2d24',
    caretColor: '#1f2d24',
    WebkitTextFillColor: '#1f2d24',
  },
  textarea: {
    minHeight: 80,
    padding: 12,
    borderRadius: 10,
    border: '1px solid #cfd8d1',
    fontSize: 16,
    background: 'white',
    resize: 'vertical',
    color: '#1f2d24',
    caretColor: '#1f2d24',
    WebkitTextFillColor: '#1f2d24',
  },
  textareaSmall: {
    minHeight: 60,
    padding: 12,
    borderRadius: 10,
    border: '1px solid #cfd8d1',
    fontSize: 16,
    background: 'white',
    resize: 'vertical',
    color: '#1f2d24',
    caretColor: '#1f2d24',
    WebkitTextFillColor: '#1f2d24',
  },
  previewBox: {
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
    background: '#eef7f0',
    color: '#254d32',
    border: '1px solid #c9ddce',
    borderRadius: 12,
    padding: 14,
    lineHeight: 1.4,
  },
  primaryButton: {
    background: '#2f7d46',
    color: 'white',
    border: 'none',
    borderRadius: 10,
    padding: '12px 18px',
    cursor: 'pointer',
    fontSize: 16,
  },
  secondaryButton: {
    background: '#eef3ef',
    color: '#254d32',
    border: '1px solid #cfd8d1',
    borderRadius: 10,
    padding: '12px 18px',
    cursor: 'pointer',
    fontSize: 16,
  },
  dangerButton: {
    background: '#fff5f5',
    color: '#9b1c1c',
    border: '1px solid #f0b8b8',
    borderRadius: 10,
    padding: '10px 14px',
    cursor: 'pointer',
    fontSize: 15,
  },
  smallButton: {
    background: '#eef3ef',
    color: '#254d32',
    border: '1px solid #cfd8d1',
    borderRadius: 8,
    padding: '8px 12px',
    cursor: 'pointer',
    fontSize: 14,
  },
  smallDangerButton: {
    background: '#fff5f5',
    color: '#9b1c1c',
    border: '1px solid #f0b8b8',
    borderRadius: 8,
    padding: '8px 12px',
    cursor: 'pointer',
    fontSize: 14,
  },
  actions: {
    marginTop: 12,
  },
  message: {
    marginTop: 16,
    color: '#254d32',
    fontWeight: 'bold',
  },
  empty: {
    color: '#66736a',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    marginTop: 16,
    background: 'white',
  },
  th: {
    textAlign: 'left',
    borderBottom: '2px solid #d9e2dc',
    padding: 10,
    color: '#254d32',
  },
  td: {
    borderBottom: '1px solid #edf1ee',
    padding: 10,
    verticalAlign: 'top',
  },
};

export default App;
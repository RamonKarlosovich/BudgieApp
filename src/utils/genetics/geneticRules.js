const BLUE_SPLIT_OPTIONS_BY_VISUAL_LINE = {
    blue: [
      {
        value: 'not_applicable',
        label: 'No aplica: el ave ya expresa línea azul',
      },
    ],
    green: [
      {
        value: 'not_carrier_blue',
        label: 'No porta azul',
      },
      {
        value: 'split_blue_confirmed',
        label: 'Portador / split azul confirmado',
      },
      {
        value: 'possible_split_blue',
        label: 'Posible portador / posible split azul',
      },
      {
        value: 'unknown',
        label: 'Desconocido',
      },
    ],
    unknown: [
      {
        value: 'unknown',
        label: 'Desconocido',
      },
      {
        value: 'not_applicable',
        label: 'No aplica',
      },
    ],
  };
  
  const GENETIC_STATE_OPTIONS = [
    {
      value: 'visible',
      label: 'Visible',
    },
    {
      value: 'portador_confirmado',
      label: 'Portador / split confirmado',
    },
    {
      value: 'posible_portador',
      label: 'Posible portador / posible split',
    },
    {
      value: 'incierto',
      label: 'Incierto',
    },
    {
      value: 'descartado',
      label: 'Descartado',
    },
  ];
  
  const FACTOR_STATE_OPTIONS = [
    {
      value: 'no_aplica',
      label: 'No aplica',
    },
    {
      value: 'factor_simple',
      label: 'Factor simple',
    },
    {
      value: 'doble_factor',
      label: 'Doble factor',
    },
    {
      value: 'desconocido',
      label: 'Desconocido',
    },
  ];
  
  function normalizarTexto(valor) {
    return String(valor || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
  }
  
  function obtenerNombreMutacion(mutacion) {
    return (
      mutacion?.nombre ||
      mutacion?.nameEs ||
      mutacion?.name_es ||
      mutacion?.nombre_es ||
      mutacion?.name ||
      'Mutación sin nombre'
    );
  }
  
  function obtenerClaveMutacion(mutacion) {
    return normalizarTexto(
      [
        mutacion?.clave,
        mutacion?.codigo,
        mutacion?.canonical_id,
        mutacion?.id_canonico,
        mutacion?.nameEn,
        mutacion?.name_en,
        mutacion?.nombre_en,
        mutacion?.nombre,
        mutacion?.nameEs,
        mutacion?.name_es,
        mutacion?.nombre_es,
        mutacion?.categoria,
        mutacion?.category,
        mutacion?.tipo_herencia,
        mutacion?.inheritanceType,
        mutacion?.inheritance_type,
        mutacion?.herencia,
      ]
        .filter(Boolean)
        .join(' ')
    );
  }
  
  function obtenerHerenciaMutacion(mutacion) {
    return normalizarTexto(
      mutacion?.tipo_herencia ||
        mutacion?.inheritanceType ||
        mutacion?.inheritance_type ||
        mutacion?.herencia
    );
  }
  
  function obtenerCategoriaMutacion(mutacion) {
    return normalizarTexto(
      mutacion?.categoria || mutacion?.category || mutacion?.tipo || ''
    );
  }
  
  function convertirABoolean(valor) {
    return valor === true || valor === 'true' || valor === 1 || valor === '1';
  }
  
  export function getBlueSplitOptionsByVisualLine(visualLine) {
    return (
      BLUE_SPLIT_OPTIONS_BY_VISUAL_LINE[visualLine] ||
      BLUE_SPLIT_OPTIONS_BY_VISUAL_LINE.unknown
    );
  }
  
  export function isBlueLineCarrierInvalid(visualLine, blueSplitStatus) {
    return (
      visualLine === 'blue' &&
      [
        'not_carrier_blue',
        'split_blue_confirmed',
        'possible_split_blue',
      ].includes(blueSplitStatus)
    );
  }
  
  export function validateBaseSeriesGenetics({ visualLine, blueSplitStatus }) {
    const errors = [];
    const warnings = [];
  
    if (isBlueLineCarrierInvalid(visualLine, blueSplitStatus)) {
      errors.push(
        'Un ave de línea azul no debe registrarse como portadora de azul. Si es azul, ya expresa la línea azul.'
      );
    }
  
    if (blueSplitStatus === 'split_green_confirmed') {
      errors.push(
        'No se permite registrar split verde. Un ave azul no puede ser portadora de verde.'
      );
    }
  
    if (visualLine === 'green' && blueSplitStatus === 'not_applicable') {
      warnings.push(
        'Un ave verde puede tener estado respecto a línea azul. Use "No porta azul", "split azul confirmado", "posible split azul" o "desconocido".'
      );
    }
  
    if (visualLine === 'blue' && blueSplitStatus !== 'not_applicable') {
      warnings.push(
        'En línea azul, el estado respecto a línea azul debe quedar como "No aplica".'
      );
    }
  
    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }
  
  export function mutationIsBaseSeries(mutacion) {
    const texto = obtenerClaveMutacion(mutacion);
  
    return (
      texto.includes('blue series') ||
      texto.includes('blue_series') ||
      texto.includes('green series') ||
      texto.includes('green_series') ||
      texto.includes('linea azul') ||
      texto.includes('línea azul') ||
      texto.includes('linea verde') ||
      texto.includes('línea verde') ||
      texto === 'azul' ||
      texto === 'verde'
    );
  }
  
  export function mutationIsRostral(mutacion) {
    const texto = obtenerClaveMutacion(mutacion);
    const categoria = obtenerCategoriaMutacion(mutacion);
  
    return (
      categoria.includes('rostral') ||
      categoria.includes('parblue') ||
      texto.includes('rostral') ||
      texto.includes('yellowface') ||
      texto.includes('yellow face') ||
      texto.includes('goldenface') ||
      texto.includes('golden face') ||
      texto.includes('cara amarilla') ||
      texto.includes('cara dorada')
    );
  }
  
  export function mutationIsSexLinkedRecessive(mutacion) {
    const texto = obtenerClaveMutacion(mutacion);
    const herencia = obtenerHerenciaMutacion(mutacion);
  
    if (
      herencia.includes('sex_linked_recessive') ||
      herencia.includes('ligada al sexo') ||
      herencia.includes('ligada_sexo') ||
      herencia.includes('ligada al sexo recesiva')
    ) {
      return true;
    }
  
    return (
      texto.includes('opaline') ||
      texto.includes('opalino') ||
      texto.includes('cinnamon') ||
      texto.includes('canela') ||
      texto.includes('ino') ||
      texto.includes('lutino') ||
      texto.includes('albino') ||
      texto.includes('texas') ||
      texto.includes('slate') ||
      texto.includes('pizarra')
    );
  }
  
  export function mutationAllowsVisible(mutacion) {
    if (!mutacion) return false;
  
    if (
      mutacion.permite_visible === undefined &&
      mutacion.allowsVisible === undefined
    ) {
      return true;
    }
  
    return convertirABoolean(mutacion.permite_visible || mutacion.allowsVisible);
  }
  
  export function mutationAllowsConfirmedSplit(mutacion) {
    if (!mutacion) return false;
  
    return convertirABoolean(
      mutacion.permite_portador ||
        mutacion.allowsSplit ||
        mutacion.allowsConfirmedSplit
    );
  }
  
  export function mutationAllowsPossibleSplit(mutacion) {
    if (!mutacion) return false;
  
    return convertirABoolean(
      mutacion.permite_posible_portador ||
        mutacion.allowsPossibleSplit ||
        mutacion.allows_possible_split
    );
  }
  
  export function mutationAllowsSimpleFactor(mutacion) {
    if (!mutacion) return false;
  
    return convertirABoolean(
      mutacion.permite_factor_simple ||
        mutacion.allowsSimpleFactor ||
        mutacion.allows_single_factor
    );
  }
  
  export function mutationAllowsDoubleFactor(mutacion) {
    if (!mutacion) return false;
  
    return convertirABoolean(
      mutacion.permite_doble_factor ||
        mutacion.allowsDoubleFactor ||
        mutacion.allows_double_factor
    );
  }
  
  export function getAllowedGeneticStates(mutacion, context = {}) {
    if (!mutacion) {
      return GENETIC_STATE_OPTIONS;
    }
  
    if (mutationIsRostral(mutacion) && context.visualLine !== 'blue') {
      return [
        {
          value: 'descartado',
          label: 'No aplica: rostral solo para línea azul',
        },
      ];
    }
  
    let states = [...GENETIC_STATE_OPTIONS];
  
    if (!mutationAllowsVisible(mutacion)) {
      states = states.filter((state) => state.value !== 'visible');
    }
  
    if (!mutationAllowsConfirmedSplit(mutacion)) {
      states = states.filter((state) => state.value !== 'portador_confirmado');
    }
  
    if (!mutationAllowsPossibleSplit(mutacion)) {
      states = states.filter((state) => state.value !== 'posible_portador');
    }
  
    if (context.sex === 'hembra' && mutationIsSexLinkedRecessive(mutacion)) {
      states = states.filter(
        (state) =>
          state.value !== 'portador_confirmado' &&
          state.value !== 'posible_portador'
      );
    }
  
    return states;
  }
  
  export function getAllowedFactorStates(mutacion, geneticState) {
    if (!mutacion) {
      return FACTOR_STATE_OPTIONS;
    }
  
    if (geneticState !== 'visible') {
      return FACTOR_STATE_OPTIONS.filter(
        (factor) => factor.value === 'no_aplica'
      );
    }
  
    const allowsSimple = mutationAllowsSimpleFactor(mutacion);
    const allowsDouble = mutationAllowsDoubleFactor(mutacion);
  
    if (!allowsSimple && !allowsDouble) {
      return FACTOR_STATE_OPTIONS.filter(
        (factor) => factor.value === 'no_aplica'
      );
    }
  
    return FACTOR_STATE_OPTIONS.filter((factor) => {
      if (factor.value === 'no_aplica') return true;
      if (factor.value === 'desconocido') return true;
      if (factor.value === 'factor_simple') return allowsSimple;
      if (factor.value === 'doble_factor') return allowsDouble;
  
      return false;
    });
  }
  
  export function findMutationById(mutaciones = [], idMutacion) {
    return mutaciones.find(
      (mutacion) => String(mutacion.id_mutacion) === String(idMutacion)
    );
  }
  
  export function validateMutationRow({ row, mutation, visualLine, sex }) {
    const errors = [];
    const warnings = [];
  
    if (!row?.id_mutacion) {
      return {
        isValid: true,
        errors,
        warnings,
      };
    }
  
    if (!mutation) {
      errors.push('Hay una mutación seleccionada que no existe en el catálogo.');
  
      return {
        isValid: false,
        errors,
        warnings,
      };
    }
  
    const mutationName = obtenerNombreMutacion(mutation);
  
    if (mutationIsBaseSeries(mutation)) {
      errors.push(
        `La mutación "${mutationName}" parece ser una serie base. La línea verde/azul debe registrarse en "Datos genéticos base", no como mutación adicional.`
      );
    }
  
    if (mutationIsRostral(mutation) && visualLine !== 'blue') {
      errors.push(
        `La mutación "${mutationName}" solo aplica para aves de línea azul. Cambia la línea visual del ave a "Línea azul" o elimina esta mutación.`
      );
    }
  
    if (
      sex === 'hembra' &&
      mutationIsSexLinkedRecessive(mutation) &&
      (row.estado_genetico === 'portador_confirmado' ||
        row.estado_genetico === 'posible_portador')
    ) {
      errors.push(
        `La mutación "${mutationName}" es ligada al sexo recesiva. En hembras no debe registrarse como portadora/split; normalmente se expresa visualmente o no está presente.`
      );
    }
  
    if (row.estado_genetico === 'visible' && !mutationAllowsVisible(mutation)) {
      errors.push(
        `La mutación "${mutationName}" no permite estado visible según el catálogo.`
      );
    }
  
    if (
      row.estado_genetico === 'portador_confirmado' &&
      !mutationAllowsConfirmedSplit(mutation)
    ) {
      errors.push(
        `La mutación "${mutationName}" no permite registrarse como portador/split confirmado según el catálogo.`
      );
    }
  
    if (
      row.estado_genetico === 'posible_portador' &&
      !mutationAllowsPossibleSplit(mutation)
    ) {
      errors.push(
        `La mutación "${mutationName}" no permite registrarse como posible portador/split según el catálogo.`
      );
    }
  
    if (
      row.estado_genetico !== 'visible' &&
      row.factor_estado &&
      row.factor_estado !== 'no_aplica'
    ) {
      errors.push(
        `La mutación "${mutationName}" solo debe manejar factor cuando está registrada como visible.`
      );
    }
  
    if (
      row.factor_estado === 'factor_simple' &&
      !mutationAllowsSimpleFactor(mutation)
    ) {
      errors.push(
        `La mutación "${mutationName}" no permite factor simple según el catálogo.`
      );
    }
  
    if (
      row.factor_estado === 'doble_factor' &&
      !mutationAllowsDoubleFactor(mutation)
    ) {
      errors.push(
        `La mutación "${mutationName}" no permite doble factor según el catálogo.`
      );
    }
  
    if (
      row.factor_estado !== 'no_aplica' &&
      row.factor_estado !== 'factor_simple' &&
      row.factor_estado !== 'doble_factor' &&
      row.factor_estado !== 'desconocido'
    ) {
      errors.push(`El factor seleccionado para "${mutationName}" no es válido.`);
    }
  
    if (
      row.estado_genetico === 'posible_portador' &&
      row.probabilidad !== '' &&
      row.probabilidad !== null &&
      row.probabilidad !== undefined &&
      (Number(row.probabilidad) < 0 || Number(row.probabilidad) > 100)
    ) {
      errors.push(`La probabilidad de "${mutationName}" debe estar entre 0 y 100.`);
    }
  
    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }
  
  export function validateMutationRows({
    visualLine,
    sex,
    mutationRows = [],
    mutationsCatalog = [],
  }) {
    const errors = [];
    const warnings = [];
  
    const selectedIds = mutationRows
      .map((row) => row.id_mutacion)
      .filter((id) => id && String(id).trim() !== '');
  
    const duplicatedIds = selectedIds.filter(
      (id, index) => selectedIds.indexOf(id) !== index
    );
  
    if (duplicatedIds.length > 0) {
      errors.push(
        'No puedes seleccionar la misma mutación más de una vez para la misma ave.'
      );
    }
  
    for (const row of mutationRows) {
      if (!row.id_mutacion) continue;
  
      const mutation = findMutationById(mutationsCatalog, row.id_mutacion);
  
      const result = validateMutationRow({
        row,
        mutation,
        visualLine,
        sex,
      });
  
      errors.push(...result.errors);
      warnings.push(...result.warnings);
    }
  
    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }
  
  export function validateBirdGenetics({
    visualLine,
    blueSplitStatus,
    sex,
    mutationRows = [],
    mutationsCatalog = [],
  }) {
    const baseResult = validateBaseSeriesGenetics({
      visualLine,
      blueSplitStatus,
    });
  
    const mutationResult = validateMutationRows({
      visualLine,
      sex,
      mutationRows,
      mutationsCatalog,
    });
  
    const errors = [...baseResult.errors, ...mutationResult.errors];
    const warnings = [...baseResult.warnings, ...mutationResult.warnings];
  
    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }
  
  export function getDefaultGeneticStateForMutation(mutacion, context = {}) {
    const allowedStates = getAllowedGeneticStates(mutacion, context);
  
    if (allowedStates.some((state) => state.value === 'visible')) {
      return 'visible';
    }
  
    if (allowedStates.some((state) => state.value === 'portador_confirmado')) {
      return 'portador_confirmado';
    }
  
    if (allowedStates.some((state) => state.value === 'posible_portador')) {
      return 'posible_portador';
    }
  
    if (allowedStates.some((state) => state.value === 'incierto')) {
      return 'incierto';
    }
  
    return allowedStates[0]?.value || 'incierto';
  }
export const VISUAL_LINES = [
    { value: "green", label: "Línea verde" },
    { value: "blue", label: "Línea azul" },
    { value: "unknown", label: "Desconocida" }
  ];
  
  export const GREEN_BLUE_SPLIT_OPTIONS = [
    {
      value: "not_carrier_blue",
      label: "No porta azul"
    },
    {
      value: "split_blue_confirmed",
      label: "Portador / split azul confirmado"
    },
    {
      value: "possible_split_blue",
      label: "Posible portador / posible split azul"
    },
    {
      value: "unknown",
      label: "Desconocido"
    }
  ];
  
  export const BLUE_LINE_SPLIT_OPTIONS = [
    {
      value: "not_applicable",
      label: "No aplica: el ave ya expresa línea azul"
    }
  ];
  
  export const GENETIC_STATES = [
    { value: "visible", label: "Visible" },
    { value: "split_confirmed", label: "Portador / split confirmado" },
    { value: "possible_split", label: "Posible portador / posible split" },
    { value: "not_present", label: "No presente" },
    { value: "unknown", label: "Desconocido / no confirmado" }
  ];
  
  export const FACTOR_STATES = [
    { value: "not_applicable", label: "No aplica" },
    { value: "single_factor", label: "Factor simple" },
    { value: "double_factor", label: "Factor doble" },
    { value: "unknown", label: "Factor desconocido" }
  ];
  
  export const CONFIRMATION_LEVELS = [
    { value: "visual", label: "Confirmado visualmente" },
    { value: "breeder_report", label: "Informado por criador" },
    { value: "genealogy", label: "Por genealogía" },
    { value: "offspring_result", label: "Confirmado por crías" },
    { value: "possible", label: "Posible / no confirmado" },
    { value: "unknown", label: "Desconocido" }
  ];
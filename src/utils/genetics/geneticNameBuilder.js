import { getMutationById } from "../../data/genetics/mutationCatalog";

const FACTOR_LABELS = {
  single_factor: "factor simple",
  double_factor: "factor doble",
  unknown: "factor desconocido",
  not_applicable: ""
};

const GENETIC_STATE_SUFFIX = {
  visible: "",
  split_confirmed: "portador confirmado",
  possible_split: "posible portador",
  unknown: "no confirmado",
  not_present: ""
};

const MUTATION_ORDER = [
  "yellowface_type_1",
  "yellowface_type_2",
  "goldenface",
  "dominant_pied",
  "recessive_pied",
  "clearflight_pied",
  "spangle",
  "opaline",
  "cinnamon",
  "clearwing",
  "greywing",
  "dilute",
  "texas_clearbody",
  "easley_clearbody",
  "german_fallow",
  "english_fallow",
  "ino",
  "blackface",
  "blackwing"
];

function sortMutationsForName(rows) {
  return [...rows].sort((a, b) => {
    const indexA = MUTATION_ORDER.indexOf(a.mutationId);
    const indexB = MUTATION_ORDER.indexOf(b.mutationId);

    return (
      (indexA === -1 ? 999 : indexA) -
      (indexB === -1 ? 999 : indexB)
    );
  });
}

export function buildVisibleGeneticName({
  baseColorName,
  visualLine,
  blueSplitStatus,
  mutationRows = []
}) {
  const parts = [];

  if (baseColorName) {
    parts.push(baseColorName);
  } else if (visualLine === "green") {
    parts.push("Verde clásico");
  } else if (visualLine === "blue") {
    parts.push("Azul clásico");
  }

  const visibleRows = mutationRows.filter(
    (row) => row.geneticState === "visible"
  );

  for (const row of sortMutationsForName(visibleRows)) {
    const mutation = getMutationById(row.mutationId);
    if (!mutation) continue;

    parts.push(mutation.nameEs);

    if (row.factor && row.factor !== "not_applicable") {
      parts.push(FACTOR_LABELS[row.factor]);
    }
  }

  if (visualLine === "green") {
    if (blueSplitStatus === "split_blue_confirmed") {
      parts.push("split azul");
    }

    if (blueSplitStatus === "possible_split_blue") {
      parts.push("posible split azul");
    }
  }

  return parts.filter(Boolean).join(" ");
}

export function buildGeneticSummaryText(mutationRows = []) {
  return mutationRows
    .map((row) => {
      const mutation = getMutationById(row.mutationId);
      if (!mutation) return null;

      const state = GENETIC_STATE_SUFFIX[row.geneticState] || "";
      const factor = FACTOR_LABELS[row.factor] || "";

      return [mutation.nameEs, factor, state].filter(Boolean).join(" ");
    })
    .filter(Boolean)
    .join(", ");
}
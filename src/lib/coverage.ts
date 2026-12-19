// Some legacy Spanish-language imports mention neither Florida nor the First Coast.
// Check the public headline and summary rather than matching the publisher name.
export const spanishCoverage = [
  'Jacksonville', 'Duval County', 'condado de Duval', 'Jaguars', 'Ponte Vedra',
  'St. Augustine', 'Fernandina', 'JAXPORT', 'First Coast', 'noreste de Florida',
].flatMap(place => ['title', 'excerpt'].map(field => `${field}.ilike.*${place}*`))
  .concat('title.ilike.*Florida*').join(',');

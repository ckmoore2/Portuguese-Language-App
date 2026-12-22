/** Reference works for European Portuguese. The app links to them; it does not copy or scrape them. */
export const REFERENCES = [
  { name: "Infopédia", by: "Porto Editora", use: "Portuguese–English and English–Portuguese meanings", url: "https://www.infopedia.pt/" },
  { name: "Dicionário Priberam", by: "Priberam", use: "Definitions, with European and Brazilian usage marked", url: "https://dicionario.priberam.org/" },
  { name: "Ciberdúvidas da Língua Portuguesa", by: "Iscte", use: "Grammar and usage questions answered by linguists", url: "https://ciberduvidas.iscte-iul.pt/" },
  { name: "Portal da Língua Portuguesa", by: "Spelling reference for Portugal", use: "Official spelling, plurals and verb forms", url: "http://www.portaldalinguaportuguesa.org/" },
] as const;

export function dictionaryLinks(headword: string) {
  const word = encodeURIComponent(headword.toLowerCase());
  return {
    infopedia: `https://www.infopedia.pt/dicionarios/portugues-ingles/${word}`,
    priberam: `https://dicionario.priberam.org/${word}`,
  };
}

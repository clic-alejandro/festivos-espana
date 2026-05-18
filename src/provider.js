const BASE_URL = '/api/provider';

async function requestJson(path) {
  const response = await fetch(`${BASE_URL}/${path}`, {
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    const error = new Error(`Request failed with status ${response.status}`);
    error.status = response.status;
    throw error;
  }

  return response.json();
}

export const publishedCalendarProvider = {
  id: 'calendarios-nacionales',
  name: 'Calendarios Nacionales',
  baseUrl: BASE_URL,

  async listCommunities(year) {
    const data = await requestJson(`${year}/comunidades.json`);
    return data.communities;
  },

  async listProvinces(year, communitySlug) {
    const data = await requestJson(`${year}/regiones/${communitySlug}/provincias.json`);
    return data.provinces.filter((province) => /^\d{2}$/.test(province.code));
  },

  async listMunicipalities(year, communitySlug, provinceSlug) {
    const data = await requestJson(`${year}/regiones/${communitySlug}/provincias/${provinceSlug}/localidades.json`);
    return data.municipalities;
  },

  async getCalendar(year, communitySlug, provinceSlug, municipalitySlug) {
    const data = await requestJson(`${year}/localidades/${communitySlug}/${provinceSlug}/${municipalitySlug}.json`);
    return {
      generatedAt: data.generatedAt,
      source: data.source,
      region: data.region,
      province: data.province,
      municipality: data.municipality,
      holidays: {
        national: data.holidays?.national ?? [],
        regional: data.holidays?.regional ?? [],
        provincial: data.holidays?.provincial ?? [],
        local: data.holidays?.local ?? [],
      },
    };
  },
};

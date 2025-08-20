function normalizeKey(s) {
    return (s || "")
      .toString()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "") // quita tildes
      .replace(/\s+/g, "")
      .toLowerCase();
  }
  
  function digitsOnly(s) {
    return String(s || "").replace(/\D/g, "");
  }
  
  function stripLeadingZeros(s) {
    const x = String(s || "");
    // conservar "0" si todos eran ceros
    const y = x.replace(/^0+/, "");
    return y.length ? y : "0";
  }
  
  function equalIdFlexible(a, b) {
    // 1) Igualdad directa por string “tal cual”
    const sa = String(a || "").trim();
    const sb = String(b || "").trim();
    if (sa === sb) return true;
  
    // 2) Igualdad ignorando guiones y ceros a la izquierda
    const da = stripLeadingZeros(digitsOnly(sa));
    const db = stripLeadingZeros(digitsOnly(sb));
    return da === db;
  }
  
  /**
   * Consulta un Google Sheet publicado y busca la fila que coincida con la cédula/ID.
   * @param {string} cedulaInput - ID leído (corto o largo).
   * @param {string} sheetId - ID del Google Sheet.
   * @param {string} sheetName - Nombre de la hoja (opcional).
   * @returns {Promise<Object|null>}
   */
  async function consultarCedulaEnGoogleSheet(cedulaInput, sheetId, sheetName = '') {
    try {
      let url = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:json`;
      if (sheetName) url += `&sheet=${encodeURIComponent(sheetName)}`;
  
      const response = await fetch(url);
      if (!response.ok) throw new Error('No se pudo obtener el Google Sheet');
  
      const text = await response.text();
      const json = JSON.parse(text.substring(47, text.length - 2));
  
      const cols = json.table.cols.map(col => col.label);
      const cedulaCol =
        cols.find(c => normalizeKey(c).includes('cedula')) || 'Cedula';
  
      const data = json.table.rows.map(row => {
        const obj = {};
        row.c.forEach((cell, i) => { obj[cols[i]] = cell ? cell.v : ''; });
        return obj;
      });
  
      const persona = data.find(row =>
        equalIdFlexible(row[cedulaCol], cedulaInput)
      );
  
      return persona || null;
    } catch (error) {
      console.error('Error consultando Google Sheet:', error);
      return null;
    }
  }
  
  // Export
  window.consultarCedulaEnGoogleSheet = consultarCedulaEnGoogleSheet;
  
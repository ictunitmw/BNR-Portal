function Reports() {
  return (
    <div style={{ padding: "30px" }}>
      <h1>Reports</h1>

      <p>Business Registration Reports</p>

      <div style={{ marginTop: "30px" }}>
        <label>GN Division</label>

        <br />

        <select style={{ marginTop: "10px", padding: "8px" }}>
          <option value="">All GN Divisions</option>
          <option value="Kokkaddicholai">Kokkaddicholai</option>
          <option value="Puthukudiyiruppu">Puthukudiyiruppu</option>
          <option value="Araiyampathy">Araiyampathy</option>
        </select>
      </div>

      <div style={{ marginTop: "20px" }}>
        <button>Generate Report</button>
      </div>
    </div>
  );
}

export default Reports;
import { Link } from "react-router-dom";

function Registrations() {
  return (
    <div style={{ padding: "30px" }}>
      <h1>Business Registrations</h1>

      <p>View and manage all business registrations.</p>

      <Link to="/registration/new">
        <button>+ New Registration</button>
      </Link>

      <div style={{ marginTop: "30px" }}>
        <p>No registrations available yet.</p>
      </div>
    </div>
  );
}

export default Registrations;
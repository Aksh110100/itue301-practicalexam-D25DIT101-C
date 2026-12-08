import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function NavBar() {
  const { user, token, role, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <Link to={token ? (role === "doctor" ? "/doctor" : "/book") : "/"}>
          MediSlot
        </Link>
      </div>

      <div className="navbar-links">
        {!token && <Link to="/">Login</Link>}

        {token && role !== "doctor" && (
          <>
            <Link to="/book">Book Appointment</Link>
            <Link to="/my-appointments">My Appointments</Link>
          </>
        )}

        {token && role === "doctor" && <Link to="/doctor">Doctor Panel</Link>}

        {token && (
          <div className="navbar-user">
            <span>{user?.name || user?.email || "User"}</span>
            <button type="button" className="btn btn-outline" onClick={handleLogout}>
              Logout
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}

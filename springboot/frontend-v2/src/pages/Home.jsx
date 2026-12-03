import { Link } from "react-router-dom";

// Decorative: rows of crops running to a low sun.
const FieldArt = () => (
  <svg className="hero-art" viewBox="0 0 480 360" role="img" aria-label="Rows of crops in a field at sunrise">
    <rect width="480" height="360" fill="#e4eedb" />
    <circle cx="350" cy="120" r="46" fill="#e3a81b" />
    <path d="M0 170 Q120 140 240 165 T480 150 V360 H0Z" fill="#9cc08a" />
    <path d="M0 215 Q140 185 260 210 T480 200 V360 H0Z" fill="#5f9a56" />
    <path d="M0 265 Q150 238 270 260 T480 252 V360 H0Z" fill="#2f7a3e" />
    <path d="M0 315 Q160 292 280 310 T480 304 V360 H0Z" fill="#1e5631" />
    <g stroke="#153f23" strokeWidth="2" strokeLinecap="round" opacity="0.55">
      <path d="M60 330l40-26M130 335l52-34M210 335l60-34M300 335l70-34M390 335l60-32" />
    </g>
  </svg>
);

const Home = () => (
  <div className="hero">
    <div className="hero-top">
      <div>
        <h1>Sell your harvest directly to buyers.</h1>
        <p className="hero-lead">
          Register once, get checked by our team, then list what you grow. Buyers deal with you, not with a chain of
          middlemen.
        </p>
      </div>
      <FieldArt />
    </div>

    <div className="stalls">
      <Link to="/register" className="stall stall-main">
        <span className="stall-title">New registration</span>
        <span className="stall-text">Farmers, buyers and delivery partners start here.</span>
      </Link>
      <Link to="/login" className="stall">
        <span className="stall-title">Log in</span>
        <span className="stall-text">Already approved? Use the user ID we gave you.</span>
      </Link>
      <Link to="/registration-status" className="stall">
        <span className="stall-title">Check registration status</span>
        <span className="stall-text">Enter your PAN to see where your request stands.</span>
      </Link>
    </div>
  </div>
);

export default Home;

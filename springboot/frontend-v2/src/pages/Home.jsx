
import Icon from "../components/Icon";
import { Link } from "react-router-dom";

const Home = () => {
  return (
    <main className="fc-home">
      {/* HERO SECTION */}
      <section className="fc-hero">
        <div className="fc-hero-content">
          <span className="fc-eyebrow">
            GROW · CONNECT · PROSPER
          </span>

          <h1>
            Your harvest deserves a <span>bigger market.</span>
          </h1>

          <p className="fc-hero-description">
            Connect directly with buyers, showcase your produce
            and bring your harvest to a wider market.
            Farmer Connect makes the journey simpler.
          </p>

          <div className="fc-hero-actions">
            <Link to="/register" className="fc-button fc-button-primary">
              Get started
              <span aria-hidden="true">→</span>
            </Link>

            <Link to="/login" className="fc-button fc-button-secondary">
              Already registered? Log in
            </Link>
          </div>

          <div className="fc-hero-note">
            <span className="fc-note-icon" aria-hidden="true">✓</span>
            Registration reviewed by our team
          </div>
        </div>

        <div className="fc-hero-visual">
          <img
            src="/images/farmer-hero.png"
            alt="Indian farmer holding a basket of freshly harvested vegetables"
            className="fc-farmer-image"
          />

          <div className="fc-image-caption">
            <span className="fc-caption-dot" />
            Fresh from the farm
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="fc-how-section">
        <div className="fc-section-heading">
          <span className="fc-eyebrow">SIMPLE BY DESIGN</span>
          <h2>From farm to buyer, in three steps.</h2>
          <p>
            A straightforward way to bring farmers and buyers together.
          </p>
        </div>

        <div className="fc-steps">
          <article className="fc-step-card">
            <div className="fc-step-number">01</div>
            <div className="fc-step-icon">
              <Icon name="userPlus" size={25} />
            </div>
            <h3>Register</h3>
            <p>
              Create your account and submit your details
              for verification.
            </p>
          </article>

          <article className="fc-step-card">
            <div className="fc-step-number">02</div>
            <div className="fc-step-icon">
              <Icon name="package" size={25} />
            </div>
            <h3>List your produce</h3>
            <p>
              Add your agricultural products, quantities
              and prices.
            </p>
          </article>

          <article className="fc-step-card">
            <div className="fc-step-number">03</div>
            <div className="fc-step-icon">
              <Icon name="handshake" size={25} /> 
            </div>
            <h3>Connect with buyers</h3>
            <p>
              Receive orders and sell your harvest directly
              through the marketplace.
            </p>
          </article>
        </div>
      </section>

      {/* FRESH PRODUCE SECTION */}
      <section className="fc-produce-section">
        <div className="fc-produce-image">
          <img
            src="/images/tomato.jpg"
            alt="Freshly harvested red tomatoes"
            loading="lazy"
          />
        </div>

        <div className="fc-produce-content">
          <span className="fc-eyebrow">FRESH FROM THE FIELD</span>
          <h2>Good produce deserves to be seen.</h2>
          <p>
            Give your harvest a place in the marketplace.
            Showcase your products and help buyers discover
            fresh agricultural produce.
          </p>

          <Link to="/register" className="fc-text-link">
            Join Farmer Connect <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      {/* FINAL CALL TO ACTION */}
      <section className="fc-final-cta">
        <div>
          <span className="fc-eyebrow fc-eyebrow-light">
            YOUR JOURNEY STARTS HERE
          </span>
          <h2>Ready to connect with your market?</h2>
          <p>
            Join Farmer Connect and take the next step
            towards reaching buyers directly.
          </p>
        </div>

        <Link to="/register" className="fc-button fc-button-yellow">
          Register now <span aria-hidden="true">→</span>
        </Link>
      </section>
    </main>
  );
};

export default Home;

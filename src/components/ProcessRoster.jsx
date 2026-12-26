import { PROCESS_ROSTER } from '../data/portfolioData';
import '../styles/ProcessRoster.css';

export default function ProcessRoster() {
  return (
    <section
      className="pf-section pf-section--surface"
      id="process"
      aria-labelledby="process-heading"
    >
      <div className="pf-shell">
        <div className="process-head">
          <div>
            <p className="pf-label reveal" style={{ '--stagger': 0 }}>
              <span className="pf-label-dot" aria-hidden="true" />
              03 · Process Roster
            </p>
            <h2
              id="process-heading"
              className="pf-heading process-heading reveal"
              style={{ '--stagger': 1 }}
            >
              How systems <span className="pf-teal">get built.</span>
            </h2>
          </div>
          <p className="pf-body process-sub reveal" style={{ '--stagger': 2 }}>
            Four repeatable engineering phases refined through campus production
            rollouts, clinical software, and handset beta programmes.
          </p>
        </div>

        <ul className="process-list reveal" style={{ '--stagger': 2 }}>
          {PROCESS_ROSTER.map((item) => (
            <li className="process-row" key={item.num}>
              <div className="process-row-main">
                <span
                  className={
                    item.accent === 'amber'
                      ? 'process-phase pf-amber'
                      : 'process-phase pf-teal'
                  }
                >
                  {item.phase}
                </span>
                <h3 className="process-title">{item.title}</h3>
                <p className="pf-body process-desc">{item.desc}</p>
              </div>
              <span className="process-num" aria-hidden="true">
                {item.num}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

import { useEffect, useState } from "react";

const bulbs = Array.from({ length: 18 }, (_, index) => index);

const ChristmasDecorations = () => {
  const [santaFlying, setSantaFlying] = useState(false);

  useEffect(() => {
    const launchSanta = () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      setSantaFlying(true);
      window.setTimeout(() => setSantaFlying(false), 18_500);
    };

    const interval = window.setInterval(launchSanta, 240_000);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <div className="lettora-christmas" aria-hidden="true">
      <div className="lettora-christmas-lights">
        <div className="lettora-light-wire" />
        <div className="lettora-bulb-row">
          {bulbs.map((bulb) => (
            <span key={bulb} className={`lettora-bulb lettora-bulb-${bulb % 5}`} />
          ))}
        </div>
        <div className="lettora-light-shine lettora-light-shine-one" />
        <div className="lettora-light-shine lettora-light-shine-two" />
      </div>

      {santaFlying && (
        <div className="lettora-santa-flight" role="presentation">
          <div className="lettora-santa-trail">✦ · ✧ ·</div>
          <div className="lettora-santa">🎅<span className="lettora-sleigh">🛷</span></div>
        </div>
      )}
    </div>
  );
};

export default ChristmasDecorations;

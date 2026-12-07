import { useEffect, useState } from "react";

export type DeviceTier = "low" | "mid" | "high";

export type DeviceProfile = {
  tier: DeviceTier;
  isMobile: boolean;
  maxDpr: number;
  width: number;
};

function computeProfile(): DeviceProfile {
  if (typeof window === "undefined") {
    return { tier: "mid", isMobile: false, maxDpr: 2, width: 1200 };
  }

  const width = window.innerWidth;
  const cores = navigator.hardwareConcurrency ?? 4;
  const memory =
    (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;
  const isMobile = width < 768;

  let tier: DeviceTier = "high";
  if (cores <= 4 || memory <= 4) tier = "low";
  else if (isMobile || width < 1280 || cores <= 8) tier = "mid";

  return {
    tier,
    isMobile,
    maxDpr: isMobile ? 1.5 : 2,
    width,
  };
}

export function useDeviceProfile(): DeviceProfile {
  const [profile, setProfile] = useState<DeviceProfile>(computeProfile);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      window.clearTimeout(frame);
      frame = window.setTimeout(() => {
        const next = computeProfile();
        setProfile((current) =>
          current.tier === next.tier &&
          current.isMobile === next.isMobile &&
          current.maxDpr === next.maxDpr &&
          Math.abs(current.width - next.width) < 120
            ? current
            : next,
        );
      }, 150);
    };

    window.addEventListener("resize", update, { passive: true });
    return () => {
      window.clearTimeout(frame);
      window.removeEventListener("resize", update);
    };
  }, []);

  return profile;
}

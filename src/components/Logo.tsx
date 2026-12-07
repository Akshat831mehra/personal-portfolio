import { brandLogos } from "../data/logos";

type LogoProps = {
  name: string;
  className?: string;
};

type GenericLogo = {
  path: string;
  title: string;
};

const genericLogos: Record<string, GenericLogo> = {
  eks: {
    title: "Amazon EKS",
    path: "M12 2.6 20 7v10l-8 4.4L4 17V7l8-4.4Zm0 4.1L7.5 9.3v5.4L12 17.4l4.5-2.7V9.3L12 6.7Zm0 3.1 1.9 1.2v2.1L12 14.3l-1.9-1.2v-2.1L12 9.8Z",
  },
  fargate: {
    title: "Amazon ECS Fargate",
    path: "M21 8.1 12 3 3 8.1v7.8L12 21l9-5.1V8.1ZM3.7 7.8 12 12.5l8.3-4.7M12 21V12.5",
  },
  registry: {
    title: "Amazon ECR",
    path: "m12 2.6 8.5 4.7L12 12 3.5 7.3 12 2.6Zm-8.5 9.8L12 17.1l8.5-4.7M3.5 16.9 12 21.6l8.5-4.7",
  },
  lock: {
    title: "Secrets Manager",
    path: "M7.5 10V7.2a4.5 4.5 0 0 1 9 0V10M5.5 10h13v11h-13V10Zm6.5 4v3",
  },
  pulse: {
    title: "CloudWatch",
    path: "M2.5 12h3.7l2.6 7 6.1-14 2.6 7h4",
  },
  globe: {
    title: "Route 53",
    path: "M12 21.5a9.5 9.5 0 1 0 0-19 9.5 9.5 0 0 0 0 19ZM2.5 12h19M12 2.5a14.5 14.5 0 0 1 4 9.5 14.5 14.5 0 0 1-4 9.5 14.5 14.5 0 0 1-4-9.5 14.5 14.5 0 0 1 4-9.5Z",
  },
  database: {
    title: "Database",
    path: "M12 3.2c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3ZM4 6.2v5.7c0 1.7 3.6 3 8 3s8-1.3 8-3V6.2M4 11.9v5.7c0 1.7 3.6 3 8 3s8-1.3 8-3v-5.7",
  },
  cloud: {
    title: "Cloud",
    path: "M17.5 19H9a7 7 0 1 1 6.7-9h1.8a4.5 4.5 0 1 1 0 9Z",
  },
};

export function Logo({ name, className }: LogoProps) {
  const brand = brandLogos[name as keyof typeof brandLogos];
  if (brand) {
    return (
      <svg
        viewBox="0 0 24 24"
        className={className}
        fill="currentColor"
        aria-hidden="true"
        focusable="false"
      >
        <path d={brand.path} />
      </svg>
    );
  }

  const icon = genericLogos[name] ?? genericLogos.cloud;
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={icon.path} />
    </svg>
  );
}

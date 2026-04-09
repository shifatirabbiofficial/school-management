import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Dhaka Model High School',
  description: 'Leading school in Bangladesh. Admissions open.',
};

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

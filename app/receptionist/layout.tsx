import ReceptionistShell from '@/components/ReceptionistShell';

export default function ReceptionistLayout({ children }: { children: React.ReactNode }) {
  return <ReceptionistShell>{children}</ReceptionistShell>;
}

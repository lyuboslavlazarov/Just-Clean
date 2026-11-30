import { Suspense } from 'react';
import { ForgotForm } from '@/components/AuthForms';

export const metadata = { title: 'Забравена парола' };

export default function Page() {
  return (
    <div className="page">
      <div className="page-head"><p className="cap">Профил</p><h1 className="h2">Забравена парола</h1></div>
      <Suspense><ForgotForm /></Suspense>
    </div>
  );
}

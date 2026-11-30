import { Suspense } from 'react';
import { NewPasswordForm } from '@/components/AuthForms';

export const metadata = { title: 'Нова парола' };

export default function Page() {
  return (
    <div className="page">
      <div className="page-head"><p className="cap">Профил</p><h1 className="h2">Нова парола</h1></div>
      <Suspense><NewPasswordForm /></Suspense>
    </div>
  );
}

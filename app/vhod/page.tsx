import { Suspense } from 'react';
import { LoginForm } from '@/components/AuthForms';

export const metadata = { title: 'Вход' };

export default function Page() {
  return (
    <div className="page">
      <div className="page-head"><p className="cap">Профил</p><h1 className="h2">Вход</h1></div>
      <Suspense><LoginForm /></Suspense>
    </div>
  );
}

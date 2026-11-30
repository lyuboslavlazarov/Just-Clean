import { Suspense } from 'react';
import { RegisterForm } from '@/components/AuthForms';

export const metadata = { title: 'Регистрация' };

export default function Page() {
  return (
    <div className="page">
      <div className="page-head"><p className="cap">Профил</p><h1 className="h2">Регистрация</h1></div>
      <Suspense><RegisterForm /></Suspense>
    </div>
  );
}

import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

export const metadata: Metadata = {
  title: 'Bagdja Console',
  description: 'Production-ready backend services for your applications.',
};

export default function LandingPage() {
  redirect('/en');
}

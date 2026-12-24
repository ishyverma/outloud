'use client';
import { useEffect } from 'react';
import { clicks } from '@/lib/sounds';

/** Listens for buttons being pressed, anywhere on the site. */
export function Clicks() {
  useEffect(clicks, []);
  return null;
}

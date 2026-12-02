'use client';

import { CheckCircle2, MapPin } from 'lucide-react';
import { motion } from 'framer-motion';

type Props = {
  variant?: 'front' | 'back';
  className?: string;
};

export function HeroListingCard({ variant = 'front', className = '' }: Props) {
  const isBack = variant === 'back';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, rotate: isBack ? -3 : 3 }}
      animate={{
        opacity: isBack ? 0.7 : 1,
        y: 0,
        rotate: isBack ? -6 : -3,
      }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: isBack ? 0.1 : 0 }}
      className={`w-full max-w-sm rounded-3xl border border-white/50 bg-white/75 p-5 shadow-2xl shadow-black/20 backdrop-blur-2xl ${className}`}
    >
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-primary shadow-sm">
          <CheckCircle2 className="h-3.5 w-3.5" />
          {isBack ? 'Audited' : 'Verified'}
        </span>
        <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">
          {isBack ? 'Sale' : 'Rent'}
        </span>
      </div>

      <div className="mt-5">
        <h3 className="text-lg font-semibold leading-tight text-primary-text">
          {isBack ? 'The Marina Heights' : 'The Eko Lumina Residences'}
        </h3>
        <p className="mt-1.5 flex items-center gap-1 text-sm text-secondary-text">
          <MapPin className="h-3.5 w-3.5" />
          {isBack ? 'Victoria Island, Lagos' : 'Lekki Phase 1, Lagos'}
        </p>
      </div>

      <div className="mt-6 grid grid-cols-3 gap-3">
        <ScoreDot label="Power" value={isBack ? 5 : 4} />
        <ScoreDot label="Water" value={isBack ? 4 : 5} />
        <ScoreDot label="Flood" value={isBack ? 5 : 4} />
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-primary-text/10 pt-4">
        <p className="text-xs font-medium text-secondary-text">
          {isBack ? '8 resident observations' : '12 resident observations'}
        </p>
        <p className="text-sm font-bold text-primary">
          {isBack ? '8.4' : '7.9'}
          <span className="text-xs font-medium text-secondary-text"> / 10</span>
        </p>
      </div>
    </motion.div>
  );
}

function ScoreDot({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-wider text-secondary-text">
        {label}
      </p>
      <div className="mt-2 flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <span
            key={n}
            className={`h-1.5 w-full rounded-full ${
              n <= value ? 'bg-primary' : 'bg-primary/15'
            }`}
          />
        ))}
      </div>
    </div>
  );
}
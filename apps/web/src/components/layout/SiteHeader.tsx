'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';

import { useAuth } from '@/context/AuthContext';

export function SiteHeader() {
  const { user, isLoading } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <>
      <header className="fixed inset-x-0 top-4 z-40 flex justify-center px-4">
        <div className="flex w-full max-w-5xl items-center justify-between gap-4 rounded-full border border-white/40 bg-white/60 px-4 py-2 shadow-sm backdrop-blur-xl sm:px-6 sm:py-2.5">
          <Link
            href="/"
            className="flex items-center"
            onClick={() => setMenuOpen(false)}
          >
            <Image
              src="/images/arya-logo.png"
              alt="Product Z"
              width={100}
              height={28}
              priority
            />
          </Link>

          {/* Desktop nav */}
          <nav className="hidden items-center gap-6 md:flex">
            <Link
              href="/listings"
              className="text-sm font-medium text-secondary-text transition-colors hover:text-primary-text"
            >
              Browse
            </Link>
            <Link
              href="/listings?kind=RENT"
              className="text-sm font-medium text-secondary-text transition-colors hover:text-primary-text"
            >
              Rent
            </Link>
            <Link
              href="/listings?kind=SALE"
              className="text-sm font-medium text-secondary-text transition-colors hover:text-primary-text"
            >
              Buy
            </Link>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {isLoading ? (
              <div className="h-9 w-24 animate-pulse rounded-full bg-white/50" />
            ) : user ? (
              <Link
                href="/dashboard"
                className="hidden rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-dark md:inline-block"
              >
                Dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="hidden rounded-full px-3 py-2 text-sm font-medium text-secondary-text transition-colors hover:text-primary-text sm:inline-block"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  className="hidden rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-dark sm:inline-block"
                >
                  Create account
                </Link>
              </>
            )}

            {/* 3-to-X morphing hamburger */}
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-secondary-text transition-colors hover:bg-white/40 hover:text-primary-text md:hidden"
            >
              {/* Top bar */}
              <motion.span
                animate={
                  menuOpen
                    ? { y: 0, rotate: 45 }
                    : { y: -5, rotate: 0 }
                }
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="absolute h-0.5 w-5 rounded-full bg-current"
              />
              {/* Middle bar — shrinks to zero, then appears mid-rotation */}
              <motion.span
                animate={
                  menuOpen
                    ? { scaleX: 0, opacity: 0 }
                    : { scaleX: 1, opacity: 1 }
                }
                transition={{ duration: 0.15, ease: 'easeOut' }}
                className="absolute h-0.5 w-5 rounded-full bg-current"
              />
              {/* Bottom bar */}
              <motion.span
                animate={
                  menuOpen
                    ? { y: 0, rotate: -45 }
                    : { y: 5, rotate: 0 }
                }
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="absolute h-0.5 w-5 rounded-full bg-current"
              />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile menu drawer */}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {menuOpen && (
              <>
                <motion.div
                  key="backdrop"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  onClick={() => setMenuOpen(false)}
                  className="fixed inset-0 z-40 bg-black/20 md:hidden"
                />

                <motion.nav
                  key="panel"
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="fixed inset-x-4 top-20 z-50 rounded-3xl border border-white/50 bg-white/60 p-2 shadow-2xl backdrop-blur-2xl md:hidden"
                >
                  <Link
                    href="/listings"
                    onClick={() => setMenuOpen(false)}
                    className="block rounded-2xl px-4 py-3 text-base font-medium text-primary-text transition-colors hover:bg-primary-darkish/10"
                  >
                    Browse
                  </Link>
                  <Link
                    href="/listings?kind=RENT"
                    onClick={() => setMenuOpen(false)}
                    className="block rounded-2xl px-4 py-3 text-base font-medium text-primary-text transition-colors hover:bg-primary-darkish/10"
                  >
                    Rent
                  </Link>
                  <Link
                    href="/listings?kind=SALE"
                    onClick={() => setMenuOpen(false)}
                    className="block rounded-2xl px-4 py-3 text-base font-medium text-primary-text transition-colors hover:bg-primary-darkish/10"
                  >
                    Buy
                  </Link>

                  <div className="my-2 border-t border-primary-text/10" />

                  {isLoading ? (
                    <div className="px-4 py-3">
                      <div className="h-9 w-full animate-pulse rounded-full bg-white/50" />
                    </div>
                  ) : user ? (
                    <Link
                      href="/dashboard"
                      onClick={() => setMenuOpen(false)}
                      className="block rounded-2xl bg-primary px-4 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-primary-dark"
                    >
                      Dashboard
                    </Link>
                  ) : (
                    <div className="space-y-2">
                      <Link
                        href="/login"
                        onClick={() => setMenuOpen(false)}
                        className="block rounded-2xl px-4 py-3 text-center text-sm font-medium text-primary-text transition-colors hover:bg-primary-darkish/10"
                      >
                        Sign in
                      </Link>
                      <Link
                        href="/register"
                        onClick={() => setMenuOpen(false)}
                        className="block rounded-2xl bg-primary px-4 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-primary-dark"
                      >
                        Create account
                      </Link>
                    </div>
                  )}
                </motion.nav>
              </>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
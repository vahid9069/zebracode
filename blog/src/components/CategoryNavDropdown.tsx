'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import { categoryPath, formatNumber } from '@/lib/site';
import type { Category } from '@/lib/types';

interface CategoryNavDropdownProps {
    categories: Category[];
}

export default function CategoryNavDropdown({ categories }: CategoryNavDropdownProps) {
    const [open, setOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setOpen(false);
            }
        };

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, []);

    if (categories.length === 0) return null;

    return (
        <div className="zc-nav-dropdown" ref={containerRef}>
            <button
                type="button"
                className="zc-nav-dropdown-trigger"
                onClick={() => setOpen((prev) => !prev)}
                aria-expanded={open}
                aria-haspopup="menu"
            >
                <span>دسته‌بندی‌ها</span>
                <ChevronDown size={14} aria-hidden="true" className={open ? 'zc-nav-chevron-open' : ''} />
            </button>

            {open && (
                <div className="zc-nav-dropdown-menu" role="menu" aria-label="دسته‌بندی مقالات">
                    <ul className="zc-nav-dropdown-list">
                        {categories.map((category) => (
                            <li key={category.slug}>
                                <Link
                                    href={categoryPath(category.slug)}
                                    role="menuitem"
                                    className="zc-nav-dropdown-link"
                                    onClick={() => setOpen(false)}
                                >
                                    <span className="zc-nav-dropdown-symbol" aria-hidden="true">{category.symbol}</span>
                                    <span className="zc-nav-dropdown-name">{category.name}</span>
                                    {typeof category.count === 'number' && (
                                        <span className="zc-nav-dropdown-count">{formatNumber(category.count)}</span>
                                    )}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}

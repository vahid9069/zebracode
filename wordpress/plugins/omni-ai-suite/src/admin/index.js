import { createElement, render, createRoot } from '@wordpress/element';
import App from './App';

// Global sprintf polyfill & defensive DOM mutation guard (prevents React removeChild crashes from browser extensions / Google Translate)
if (typeof window !== 'undefined') {
  if (typeof window.sprintf !== 'function') {
    window.sprintf = (format, ...args) => {
      if (typeof window.wp?.i18n?.sprintf === 'function') {
        return window.wp.i18n.sprintf(format, ...args);
      }
      let i = 0;
      return String(format || '').replace(/%[sdf1-9\$]*/g, () => args[i++] ?? '');
    };
  }

  if (typeof Node === 'function' && Node.prototype && !Node.prototype.__omniSafeDomPatched) {
    Node.prototype.__omniSafeDomPatched = true;
    const originalRemoveChild = Node.prototype.removeChild;
    Node.prototype.removeChild = function (child) {
      if (child && child.parentNode !== this) {
        return child;
      }
      return originalRemoveChild.apply(this, arguments);
    };

    const originalInsertBefore = Node.prototype.insertBefore;
    Node.prototype.insertBefore = function (newNode, referenceNode) {
      if (referenceNode && referenceNode.parentNode !== this) {
        return newNode;
      }
      return originalInsertBefore.apply(this, arguments);
    };
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const container = document.getElementById('omni-ai-admin-root');
  if (!container) return;

  if (createRoot) {
    const root = createRoot(container);
    root.render(createElement(App));
  } else if (render) {
    render(createElement(App), container);
  }
});

// ============================================================
// modal.js — Reusable Modal Dialog Component
// ============================================================

let activeModal = null;

/**
 * Show a modal dialog.
 * @param {Object} options
 * @param {string} options.title — Modal title
 * @param {string} options.content — HTML content for the modal body
 * @param {string} [options.size] — 'default' | 'lg'
 * @param {Array} [options.actions] — Array of { label, class, onClick }
 * @param {Function} [options.onClose] — Called when modal is closed
 * @param {Function} [options.onMount] — Called after modal is mounted (receives modal body element)
 */
export function showModal({ title, content, size = 'default', actions = [], onClose, onMount }) {
  closeModal(); // Close any existing modal

  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.id = 'modal-overlay';

  const sizeClass = size === 'lg' ? 'modal-lg' : '';

  overlay.innerHTML = `
    <div class="modal ${sizeClass}">
      <div class="modal-header">
        <h3 class="modal-title">${title}</h3>
        <button class="modal-close" id="modal-close-btn" type="button">&times;</button>
      </div>
      <div class="modal-body" id="modal-body">
        ${content}
      </div>
      ${actions.length > 0 ? `
        <div class="modal-footer" id="modal-footer">
          ${actions.map((a, i) => `
            <button class="btn ${a.class || 'btn-secondary'}" data-action-idx="${i}" type="button">${a.label}</button>
          `).join('')}
        </div>
      ` : ''}
    </div>
  `;

  document.body.appendChild(overlay);
  activeModal = overlay;

  // Close on overlay click
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal(onClose);
  });

  // Close button
  overlay.querySelector('#modal-close-btn').addEventListener('click', () => closeModal(onClose));

  // Action buttons
  actions.forEach((action, i) => {
    const btn = overlay.querySelector(`[data-action-idx="${i}"]`);
    if (btn && action.onClick) {
      btn.addEventListener('click', () => action.onClick(overlay));
    }
  });

  // Escape key
  const escHandler = (e) => {
    if (e.key === 'Escape') {
      closeModal(onClose);
      document.removeEventListener('keydown', escHandler);
    }
  };
  document.addEventListener('keydown', escHandler);

  // onMount callback
  if (onMount) {
    setTimeout(() => onMount(overlay.querySelector('#modal-body')), 50);
  }

  return overlay;
}

/**
 * Close the active modal.
 */
export function closeModal(callback) {
  if (activeModal) {
    activeModal.remove();
    activeModal = null;
  }
  if (callback) callback();
}

/**
 * Show a confirmation dialog.
 */
export function showConfirm({ title, message, icon = '⚠️', confirmLabel = 'Confirm', confirmClass = 'btn-danger', onConfirm }) {
  showModal({
    title: title || 'Confirm Action',
    content: `
      <div class="confirm-body">
        <div class="confirm-icon">${icon}</div>
        <p class="confirm-message">${message}</p>
      </div>
    `,
    actions: [
      { label: 'Cancel', class: 'btn-secondary', onClick: () => closeModal() },
      {
        label: confirmLabel,
        class: confirmClass,
        onClick: () => {
          closeModal();
          if (onConfirm) onConfirm();
        }
      },
    ]
  });
}

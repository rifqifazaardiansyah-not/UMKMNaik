/**
 * Shared Table Pagination Helper
 * Keeps table cards compact (10 rows per page by default) with consistent controls.
 */

export const DEFAULT_PAGE_SIZE = 10;

/**
 * Slices an array for the requested page while clamping out-of-range page numbers.
 */
export function paginateItems(items, requestedPage = 1, pageSize = DEFAULT_PAGE_SIZE) {
  const list = Array.isArray(items) ? items : [];
  const size = Math.max(1, Number(pageSize) || DEFAULT_PAGE_SIZE);
  const totalItems = list.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / size));
  const page = Math.min(Math.max(1, Number(requestedPage) || 1), totalPages);
  const startIndex = (page - 1) * size;
  const endIndex = Math.min(startIndex + size, totalItems);

  return {
    pageItems: list.slice(startIndex, endIndex),
    page,
    totalPages,
    totalItems,
    startIndex,
    endIndex
  };
}

/**
 * Builds a compact list of page numbers and ellipsis markers.
 */
function buildPageRange(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const pages = [1];
  const left = Math.max(2, currentPage - 1);
  const right = Math.min(totalPages - 1, currentPage + 1);

  if (left > 2) pages.push('...');
  for (let p = left; p <= right; p++) {
    pages.push(p);
  }
  if (right < totalPages - 1) pages.push('...');
  pages.push(totalPages);

  return pages;
}

/**
 * Updates the count label and renders Prev / page numbers / Next buttons.
 */
export function renderPagination({
  countEl,
  controlsEl,
  page = 1,
  totalPages = 1,
  totalItems = 0,
  pageSize = DEFAULT_PAGE_SIZE,
  itemLabel = 'data',
  onPageChange
}) {
  const safeTotalPages = Math.max(1, Number(totalPages) || 1);
  const safePage = Math.min(Math.max(1, Number(page) || 1), safeTotalPages);
  const size = Math.max(1, Number(pageSize) || DEFAULT_PAGE_SIZE);

  if (countEl) {
    if (totalItems === 0) {
      countEl.textContent = `Menampilkan 0 ${itemLabel}`;
    } else {
      const start = (safePage - 1) * size + 1;
      const end = Math.min(safePage * size, totalItems);
      countEl.textContent = `Menampilkan ${start}–${end} dari ${totalItems} ${itemLabel}`;
    }
  }

  if (!controlsEl) return;
  controlsEl.innerHTML = '';

  const createBtn = (label, targetPage, { disabled = false, active = false, ariaLabel = '' } = {}) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `pager-btn${active ? ' on' : ''}`;
    btn.textContent = label;
    btn.disabled = disabled;
    if (ariaLabel) btn.setAttribute('aria-label', ariaLabel);
    if (active) btn.setAttribute('aria-current', 'page');
    if (!disabled && !active && typeof onPageChange === 'function') {
      btn.addEventListener('click', () => onPageChange(targetPage));
    }
    return btn;
  };

  controlsEl.appendChild(
    createBtn('Sebelumnya', safePage - 1, {
      disabled: totalItems === 0 || safePage <= 1,
      ariaLabel: 'Halaman sebelumnya'
    })
  );

  if (totalItems > 0) {
    for (const item of buildPageRange(safePage, safeTotalPages)) {
      if (item === '...') {
        const span = document.createElement('span');
        span.className = 'pager-ellipsis';
        span.textContent = '...';
        controlsEl.appendChild(span);
      } else {
        controlsEl.appendChild(
          createBtn(String(item), item, {
            active: item === safePage,
            ariaLabel: `Halaman ${item}`
          })
        );
      }
    }
  }

  controlsEl.appendChild(
    createBtn('Berikutnya', safePage + 1, {
      disabled: totalItems === 0 || safePage >= safeTotalPages,
      ariaLabel: 'Halaman berikutnya'
    })
  );
}

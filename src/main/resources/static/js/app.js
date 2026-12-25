(() => {
    'use strict';

    const state = {
        products: [],
        selectedProductId: null
    };

    const els = {
        productsTableBody: document.getElementById('productsTableBody'),
        productsAlert: document.getElementById('productsAlert'),
        productSearch: document.getElementById('productSearch'),
        orderForm: document.getElementById('orderForm'),
        orderProduct: document.getElementById('orderProduct'),
        orderQuantity: document.getElementById('orderQuantity'),
        orderTotal: document.getElementById('orderTotal'),
        orderAlert: document.getElementById('orderAlert'),
        submitOrderBtn: document.getElementById('submitOrderBtn'),
        ordersTableBody: document.getElementById('ordersTableBody'),
        ordersCountBadge: document.getElementById('ordersCountBadge'),
        refreshOrdersBtn: document.getElementById('refreshOrdersBtn'),
        orderTabBtn: document.getElementById('order-tab')
    };

    const currencyFormatter = new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD'
    });

    function formatCurrency(value) {
        const num = Number(value);
        return Number.isFinite(num) ? currencyFormatter.format(num) : '$0.00';
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text ?? '';
        return div.innerHTML;
    }

    function showAlert(el, message, type = 'danger') {
        el.className = `alert alert-${type}`;
        el.textContent = message;
    }

    function hideAlert(el) {
        el.classList.add('d-none');
        el.textContent = '';
    }

    function renderProducts(filter = '') {
        const term = filter.trim().toLowerCase();
        const filtered = term
            ? state.products.filter(p =>
                [p.productId, p.productName, p.brand, p.productType]
                    .filter(Boolean)
                    .some(field => String(field).toLowerCase().includes(term)))
            : state.products;

        if (filtered.length === 0) {
            els.productsTableBody.innerHTML =
                '<tr><td colspan="6" class="text-center text-muted py-4">No matching products found.</td></tr>';
            return;
        }

        els.productsTableBody.innerHTML = filtered.map(product => {
            const selectedClass = product.productId === state.selectedProductId ? 'product-row-selected' : '';
            return `
                <tr class="${selectedClass}" data-product-id="${escapeHtml(product.productId)}">
                    <td class="font-monospace small">${escapeHtml(product.productId)}</td>
                    <td class="fw-medium">${escapeHtml(product.productName)}</td>
                    <td>${escapeHtml(product.brand || '—')}</td>
                    <td><span class="badge text-bg-light border">${escapeHtml(product.productType || 'General')}</span></td>
                    <td class="text-end fw-semibold">${formatCurrency(product.productPrice)}</td>
                    <td class="text-end">
                        <button type="button" class="btn btn-sm btn-outline-primary order-product-btn"
                                data-product-id="${escapeHtml(product.productId)}">
                            <i class="fa-solid fa-cart-plus me-1"></i>Order
                        </button>
                    </td>
                </tr>`;
        }).join('');
    }

    function populateProductSelect() {
        const current = els.orderProduct.value;
        const options = state.products.map(p =>
            `<option value="${escapeHtml(p.productId)}">${escapeHtml(p.productName)} (${formatCurrency(p.productPrice)})</option>`
        ).join('');
        els.orderProduct.innerHTML = `<option value="">Select a product...</option>${options}`;
        if (current) {
            els.orderProduct.value = current;
        }
        updateOrderTotal();
    }

    function updateOrderTotal() {
        const product = state.products.find(p => p.productId === els.orderProduct.value);
        const qty = Math.max(0, Number.parseInt(els.orderQuantity.value, 10) || 0);
        const total = product ? Number(product.productPrice) * qty : 0;
        els.orderTotal.textContent = formatCurrency(total);
    }

    async function loadProducts() {
        hideAlert(els.productsAlert);
        try {
            const response = await fetch('/products');
            if (!response.ok) {
                throw new Error(`Failed to load products (HTTP ${response.status})`);
            }
            state.products = await response.json();
            renderProducts(els.productSearch.value);
            populateProductSelect();
        } catch (err) {
            showAlert(els.productsAlert, err.message || 'Unable to load products.');
            els.productsTableBody.innerHTML =
                '<tr><td colspan="6" class="text-center text-muted py-4">Products unavailable.</td></tr>';
        }
    }

    async function loadOrders() {
        try {
            const response = await fetch('/orders');
            if (!response.ok) {
                return;
            }
            const orders = await response.json();
            els.ordersCountBadge.textContent = String(orders.length);

            if (orders.length === 0) {
                els.ordersTableBody.innerHTML =
                    '<tr><td colspan="6" class="text-center text-muted py-4">No orders placed yet.</td></tr>';
                return;
            }

            els.ordersTableBody.innerHTML = orders.map(order => {
                const placedAt = order.createdAt
                    ? new Date(order.createdAt).toLocaleString()
                    : '—';
                const productName = order.product ? order.product.productName : '—';
                return `
                    <tr>
                        <td class="font-monospace small">${escapeHtml(order.id)}</td>
                        <td>
                            <div class="fw-medium">${escapeHtml(order.customerName)}</div>
                            <div class="small text-muted">${escapeHtml(order.customerEmail)}</div>
                        </td>
                        <td>${escapeHtml(productName)}</td>
                        <td class="text-end">${escapeHtml(order.quantity)}</td>
                        <td class="text-end fw-semibold">${formatCurrency(order.totalPrice)}</td>
                        <td class="small text-muted">${escapeHtml(placedAt)}</td>
                    </tr>`;
            }).join('');
        } catch {
            // Keep existing table state on transient error
        }
    }

    function bindEvents() {
        els.productSearch.addEventListener('input', event => {
            renderProducts(event.target.value);
        });

        els.productsTableBody.addEventListener('click', event => {
            const button = event.target.closest('.order-product-btn');
            const row = event.target.closest('tr[data-product-id]');
            if (row) {
                state.selectedProductId = row.dataset.productId;
                renderProducts(els.productSearch.value);
            }
            if (button) {
                els.orderProduct.value = button.dataset.productId;
                updateOrderTotal();
                const tab = bootstrap.Tab.getOrCreateInstance(els.orderTabBtn);
                tab.show();
            }
        });

        els.orderProduct.addEventListener('change', updateOrderTotal);
        els.orderQuantity.addEventListener('input', updateOrderTotal);
        els.orderForm.addEventListener('reset', () => {
            hideAlert(els.orderAlert);
            setTimeout(updateOrderTotal, 0);
        });

        els.orderForm.addEventListener('submit', async event => {
            event.preventDefault();
            hideAlert(els.orderAlert);

            const payload = {
                customerName: document.getElementById('customerName').value.trim(),
                customerEmail: document.getElementById('customerEmail').value.trim(),
                productId: els.orderProduct.value,
                quantity: Number.parseInt(els.orderQuantity.value, 10),
                notes: document.getElementById('orderNotes').value.trim()
            };

            els.submitOrderBtn.disabled = true;
            try {
                const response = await fetch('/orders', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                const body = await response.json().catch(() => ({}));

                if (!response.ok) {
                    const fieldMessages = body.fields ? Object.values(body.fields).join(' ') : '';
                    const msg = fieldMessages || body.error || `Order failed (HTTP ${response.status})`;
                    showAlert(els.orderAlert, msg, 'danger');
                    return;
                }

                showAlert(
                    els.orderAlert,
                    `Order #${body.id} placed successfully for ${body.product?.productName || payload.productId} (${formatCurrency(body.totalPrice)}).`,
                    'success'
                );
                els.orderForm.reset();
                await loadOrders();
            } catch (err) {
                showAlert(els.orderAlert, err.message || 'Unable to submit order.', 'danger');
            } finally {
                els.submitOrderBtn.disabled = false;
            }
        });

        els.refreshOrdersBtn.addEventListener('click', loadOrders);
    }

    bindEvents();
    loadProducts();
    loadOrders();
})();

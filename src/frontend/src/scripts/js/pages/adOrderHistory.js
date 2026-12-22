/**
 * 파일 역할: ad-order-history 페이지의 스탬프 결제 내역 목록 렌더링을 담당하는 스크립트 파일.
 */
(() => {
    const ORDER_STORAGE_KEY = 'mnmsAdOrderHistory';
    const listElement = document.getElementById('ad-order-history-list');
    const emptyElement = document.getElementById('ad-order-history-empty');

    if (!listElement || !emptyElement) return;

    const WAITING_REFRESH_MS = 15000;
    let hasWaitingPayment = false;

    const ORDER_STATUS_LABELS = {
        PAID: '결제완료',
        CANCELING: '취소 확인 중',
        CANCELED: '결제취소',
        REFUND_REQUESTED: '환불 신청 접수',
        REFUNDED: '환불완료'
    };

    const formatPrice = (value) => `${Number(value || 0).toLocaleString('ko-KR')}원`;
    const formatDateTime = (value) => {
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return '-';

        return new Intl.DateTimeFormat('ko-KR', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        }).format(date);
    };

    const normalizePaymentStatus = (item = {}) => {
        if (ORDER_STATUS_LABELS[item.orderStatus]) return ORDER_STATUS_LABELS[item.orderStatus];

        const rawStatus = String(item.status || '').trim();
        const actionType = String(item.actionType || '').trim().toUpperCase();
        const amount = Number(item.amount || item.stampCount || 0);

        if (rawStatus.includes('취소') || actionType === 'STAMP_PURCHASE_CANCEL' || amount < 0) {
            return '결제취소';
        }

        return rawStatus || '결제완료';
    };

    const getPaymentStatusClass = (status) => /취소|환불/.test(String(status || '')) ? 'cancel' : 'complete';

    const readOrderHistory = () => {
        try {
            const raw = window.localStorage.getItem(ORDER_STORAGE_KEY);
            const parsed = JSON.parse(raw || '[]');
            return Array.isArray(parsed) ? parsed : [];
        } catch (error) {
            return [];
        }
    };

    const createStoredPaymentItems = () => readOrderHistory().map((order) => {
        const status = normalizePaymentStatus(order);
        const stampCount = Math.abs(Number(order.stampCount || order.durationDays || 0));

        return {
            id: order.id || `STAMP-PAYMENT-${order.orderedAt || Date.now()}`,
            type: getPaymentStatusClass(status),
            title: order.planName || '스탬프 구매',
            status,
            createdAt: order.orderedAt,
            meta: [
                ['구매상품', order.planName || '-'],
                ['스탬프', `${stampCount.toLocaleString('ko-KR')}개`],
                ['주문번호', order.id || '-'],
                ['주문일시', formatDateTime(order.orderedAt)],
                ['공급가액', formatPrice(order.supplyPrice)],
                ['부가세', formatPrice(order.vat)],
                ['결제금액', formatPrice(order.totalPrice)]
            ]
        };
    });

    const createPaymentItems = (paymentHistories = []) => paymentHistories.map((item) => {
        const amount = Math.abs(Number(item.amount || 0));
        const status = normalizePaymentStatus(item);
        const title = item.actionLabel || (status === '결제취소' ? '스탬프 결제취소' : '스탬프 구매');

        return {
            id: item.id || `STAMP-PAYMENT-${item.createdAt || Date.now()}`,
            type: getPaymentStatusClass(status),
            title,
            status,
            createdAt: item.createdAt,
            orderId: item.sourceLabel,
            refund: item.refund,
            meta: [
                ['구매상품', item.reason || title],
                ['스탬프', `${amount.toLocaleString('ko-KR')}개`],
                ...(item.totalPrice ? [['결제금액', formatPrice(item.totalPrice)]] : []),
                ...(item.payTypeLabel ? [['결제수단', item.payTypeLabel]] : []),
                ['주문번호', item.sourceLabel || '-'],
                ['결제일시', formatDateTime(item.createdAt)]
            ]
        };
    });

    const createWaitingItem = (order) => ({
        type: 'waiting',
        title: '스탬프 구매',
        status: '결제대기',
        orderId: order.orderId,
        isWaiting: true,
        virtualAccount: order.accountNumber,
        meta: [
            ['구매상품', order.planName],
            ['주문번호', order.orderId],
            ['입금은행', order.bankName || '-'],
            ['입금계좌', order.accountNumber || '페이앱 결제창에서 확인해주세요'],
            ['예금주', order.accountHolder || '-'],
            ['입금액', formatPrice(order.amount)],
            ...(order.expiresAt ? [['입금 기한', `${formatDateTime(order.expiresAt)}까지`]] : [])
        ]
    });

    const createUnpaidCanceledItem = (order) => ({
        type: 'cancel',
        title: '스탬프 구매',
        status: order.isExpired ? '미입금 취소' : '결제취소',
        createdAt: order.createdAt,
        meta: [
            ['구매상품', order.planName],
            ['주문번호', order.orderId],
            ['주문금액', formatPrice(order.amount)],
            ['취소 사유', `${order.cancelReason} (입금 전)`],
            ['주문일시', formatDateTime(order.createdAt)]
        ]
    });

    const renderWaitingActions = (item) => {
        if (!item.isWaiting) return '';
        const copyButton = item.virtualAccount
            ? `<button type="button" class="btn btn-outline btn-sm" data-copy-account="${sanitizeHTML(item.virtualAccount)}">계좌번호 복사</button>`
            : '';
        return `
            <div class="stamp-refund-actions" data-order-id="${sanitizeHTML(item.orderId)}">
                ${copyButton}
                <button type="button" class="btn btn-outline btn-sm" data-refund-action="cancel-unpaid">주문 취소</button>
            </div>`;
    };

    const formatTransferDate = (value) => new Intl.DateTimeFormat('ko-KR', {
        timeZone: 'Asia/Seoul', month: 'long', day: 'numeric'
    }).format(new Date(value));

    const renderRefundPolicy = (refund) => refund.feeAmount ? `
                    <p class="stamp-refund-form-notice">가상계좌 결제는 결제사를 통한 취소가 불가능해 회사가 직접 계좌이체로 환불합니다. 이에 따른 가상계좌 결제 수수료와 이체 비용 ${formatPrice(refund.feeAmount)}을 공제한 금액입니다.</p>
                    <p class="stamp-refund-form-notice">결제 후 3일 이내에는 즉시 환불이 어렵습니다. 이 결제의 환불금은 <strong>${formatTransferDate(refund.transferAvailableAt)}부터</strong> 순차적으로 보내드립니다.</p>` : '';

    const renderRefundActions = (item) => {
        const { refund, orderId } = item;
        if (!refund?.canCancel && !refund?.canRequestRefund) return '';
        const safeOrderId = sanitizeHTML(orderId);
        const required = refund.needsRefundAccount ? 'required' : '';

        return `
            <div class="stamp-refund-actions" data-order-id="${safeOrderId}">
                <button type="button" class="btn btn-outline btn-sm" data-refund-action="${refund.canCancel ? 'cancel' : 'open'}">${refund.canCancel ? '결제취소' : '환불 신청'}</button>
                <form class="stamp-refund-form hidden" data-refund-form>
                    <p>예상 환불액 <strong>${formatPrice(refund.refundAmount)}</strong> · 회수 스탬프 <strong>${refund.remaining.toLocaleString('ko-KR')}개</strong></p>${renderRefundPolicy(refund)}
                    <label>환불 사유<textarea name="reason" rows="2" maxlength="500" required></textarea></label>
                    ${refund.needsRefundAccount ? `
                        <label>은행명<input name="bankName" maxlength="30" ${required}></label>
                        <label>계좌번호<input name="accountNumber" inputmode="numeric" maxlength="30" autocomplete="off" ${required}></label>
                        <label>예금주<input name="accountHolder" maxlength="50" ${required}></label>
                        <p class="stamp-refund-form-notice">계좌정보는 환불 처리에만 사용하며, 계좌번호는 처리가 끝나면 끝 4자리만 남기고 삭제합니다.</p>` : ''}
                    <button type="submit" class="btn btn-primary btn-sm">환불 신청하기</button>
                </form>
            </div>`;
    };

    const renderItems = (items) => {
        if (!items.length) {
            emptyElement.classList.remove('hidden');
            listElement.innerHTML = '';
            return;
        }

        emptyElement.classList.add('hidden');
        listElement.innerHTML = items
            .map((item) => `
                <article class="ad-order-history-item" aria-label="${sanitizeHTML(item.title)}">
                    <div class="ad-order-history-item-top">
                        <strong>${sanitizeHTML(item.title)}</strong>
                        <span class="ad-order-history-status ad-order-history-status--${item.type}">${sanitizeHTML(item.status)}</span>
                    </div>
                    <dl class="ad-order-history-meta">
                        ${item.meta.map(([label, value], index) => `
                            <div class="${index === item.meta.length - 1 ? 'ad-order-history-meta-total' : ''}">
                                <dt>${sanitizeHTML(label)}</dt>
                                <dd>${sanitizeHTML(value)}</dd>
                            </div>
                        `).join('')}
                    </dl>
                    ${renderWaitingActions(item)}
                    ${renderRefundActions(item)}
                </article>
            `)
            .join('');
    };

    const loadStampPaymentHistory = async () => {
        if (typeof Auth !== 'undefined' && !Auth.isAuthenticated()) {
            window.location.href = '/login';
            return;
        }

        try {
            const response = await APIClient.get('/users/me/stamps/payments', { limit: 50 });
            const unpaidPayments = response.unpaidPayments || [];
            const waitingPayments = unpaidPayments.filter((order) => order.status === 'WAITING');
            hasWaitingPayment = waitingPayments.length > 0;
            const items = [
                ...waitingPayments.map(createWaitingItem),
                ...[
                    ...unpaidPayments.filter((order) => order.status !== 'WAITING').map(createUnpaidCanceledItem),
                    ...createPaymentItems(response.stampPaymentHistories)
                ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
            ];
            renderItems(items);
        } catch (error) {
            // 자동 갱신이 실패하면 이미 표시한 내역을 유지한다.
            if (listElement.children.length) return;
            const items = createStoredPaymentItems()
                .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
            renderItems(items);
        }
    };

    const openRefundForm = (container) => {
        container.querySelector('[data-refund-form]').classList.remove('hidden');
        container.querySelector('[data-refund-action]').classList.add('hidden');
        container.querySelector('[name="reason"]').focus();
    };

    const submitRefundAction = async (container, button, path, data) => {
        button.disabled = true;
        try {
            const orderId = encodeURIComponent(container.dataset.orderId);
            const response = await APIClient.post(`/users/me/stamps/purchases/${orderId}/${path}`, data);
            alert(response.message || '처리되었습니다.');
            await loadStampPaymentHistory();
        } catch (error) {
            alert(error.message || '처리하지 못했습니다. 잠시 후 다시 시도해주세요.');
            button.disabled = false;
            if (error.data?.reasonCode === 'REFUND_REQUEST_REQUIRED') openRefundForm(container);
        }
    };

    listElement.addEventListener('click', async (event) => {
        const copyButton = event.target.closest('[data-copy-account]');
        if (copyButton) {
            try {
                await navigator.clipboard.writeText(copyButton.dataset.copyAccount);
                alert('계좌번호를 복사했습니다.');
            } catch (_error) {
                alert(`복사하지 못했습니다. 계좌번호: ${copyButton.dataset.copyAccount}`);
            }
            return;
        }
        const button = event.target.closest('[data-refund-action]');
        if (!button) return;
        const container = button.closest('[data-order-id]');
        if (button.dataset.refundAction === 'open') {
            openRefundForm(container);
            return;
        }
        if (button.dataset.refundAction === 'cancel-unpaid') {
            if (!window.confirm('이 주문을 취소할까요? 이미 입금했다면 취소하지 말고 잠시 기다려주세요.')) return;
            submitRefundAction(container, button, 'cancel-unpaid', {});
            return;
        }
        if (!window.confirm('결제를 전액 취소할까요? 지급된 스탬프는 바로 회수됩니다.')) return;
        submitRefundAction(container, button, 'cancel', {});
    });

    listElement.addEventListener('submit', (event) => {
        const form = event.target.closest('[data-refund-form]');
        if (!form) return;
        event.preventDefault();
        if (!window.confirm('환불을 신청할까요? 신청하면 남은 스탬프가 바로 회수됩니다.')) return;
        submitRefundAction(form.closest('[data-order-id]'), form.querySelector('[type="submit"]'), 'refund-requests', Object.fromEntries(new FormData(form)));
    });

    // 결제대기 주문이 있으면 입금 확인 결과를 자동으로 반영한다. 환불 신청서를 작성 중이면 건너뛴다.
    window.setInterval(() => {
        if (!hasWaitingPayment || document.hidden || !listElement.isConnected) return;
        if (listElement.querySelector('[data-refund-form]:not(.hidden)')) return;
        loadStampPaymentHistory();
    }, WAITING_REFRESH_MS);

    loadStampPaymentHistory();
})();

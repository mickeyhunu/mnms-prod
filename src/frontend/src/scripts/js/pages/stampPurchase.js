/**
 * 스탬프 상품 선택과 페이앱 결제 요청/결과 확인 흐름을 담당한다.
 */
(() => {
    const planList = document.getElementById('stamp-plan-list');
    const selectedProduct = document.getElementById('stamp-selected-product');
    const productPrice = document.getElementById('stamp-product-price');
    const vatPrice = document.getElementById('stamp-vat-price');
    const totalPrice = document.getElementById('stamp-total-price');
    const paymentCard = document.getElementById('stamp-payment-card');
    const purchaseButton = document.getElementById('stamp-purchase-submit');
    const purchaseSubmitBar = document.getElementById('stamp-purchase-submit-bar');
    const paymentStatus = document.getElementById('stamp-payment-status');
    const phoneField = document.getElementById('stamp-payment-phone-field');
    const phoneInput = document.getElementById('stamp-payment-phone');

    if (!planList || !selectedProduct || !productPrice || !vatPrice || !totalPrice) return;

    const plans = {
        starter: { name: '🥉 스타터팩', composition: '스탬프 5개', price: 100000 },
        basic: { name: '🥈 베이직팩', composition: '스탬프 10개 + 1개', price: 200000 },
        premium: { name: '🥇 프리미엄팩', composition: '스탬프 20개 + 3개', price: 400000 },
        vip: { name: '💎 VIP팩', composition: '스탬프 30개 + 5개', price: 600000 },
        test: { name: '🧪 결제 테스트', composition: '스탬프 1개', price: 909, allowedUserIds: [50] }
    };
    const STATUS_POLL_COUNT = 10;
    const STATUS_POLL_INTERVAL_MS = 1500;
    const state = { plan: null, isSubmitting: false };
    const formatPrice = (value) => `${value.toLocaleString('ko-KR')}원`;

    // 표시 여부만 정한다. 구매 권한은 서버에서 다시 확인한다.
    const canSeePlan = (plan) => !plan.allowedUserIds
        || (typeof Auth !== 'undefined' && plan.allowedUserIds.includes(Number(Auth.getUser()?.id)));

    const setStatus = (message) => {
        if (paymentStatus) paymentStatus.textContent = message;
    };

    const renderPlanList = () => {
        planList.innerHTML = Object.entries(plans).filter(([, plan]) => canSeePlan(plan)).map(([code, plan]) => {
            const selected = code === state.plan;
            return `<tr class="stamp-plan-row${selected ? ' is-selected' : ''}" data-stamp-plan="${code}" aria-current="${selected}">
                <th scope="row"><button type="button" class="stamp-plan-select" data-stamp-plan="${code}"><span class="stamp-plan-select-dot" aria-hidden="true"></span><span>${plan.name}</span></button></th>
                <td>${plan.composition}</td><td>${formatPrice(plan.price)}</td></tr>`;
        }).join('');
    };

    const renderPaymentSummary = () => {
        const plan = plans[state.plan];
        if (!plan) return;
        const vat = Math.round(plan.price * 0.1);
        selectedProduct.textContent = plan.name;
        productPrice.textContent = formatPrice(plan.price);
        vatPrice.textContent = formatPrice(vat);
        totalPrice.textContent = formatPrice(plan.price + vat);
        paymentCard?.classList.remove('hidden');
        purchaseSubmitBar?.classList.remove('hidden');
        if (purchaseButton) {
            purchaseButton.disabled = state.isSubmitting;
            purchaseButton.textContent = state.isSubmitting
                ? '결제창으로 이동 중...'
                : `${formatPrice(plan.price + vat)} 결제하기`;
            purchaseButton.setAttribute('aria-label', `${plan.name} ${purchaseButton.textContent}`);
        }
    };

    // 결제창에서 돌아왔을 때 서버가 받은 결제통보 결과를 확인한다.
    const checkReturnedPayment = async () => {
        const orderId = new URLSearchParams(window.location.search).get('orderId');
        if (!orderId) return;
        history.replaceState({}, '', '/stamp-purchase');

        for (let attempt = 0; attempt < STATUS_POLL_COUNT; attempt += 1) {
            let order;
            try {
                order = await APIClient.get(`/users/me/stamps/purchases/${encodeURIComponent(orderId)}`);
            } catch (error) {
                if (error.status === 401 || error.status === 404) break;
            }
            if (order?.status === 'PAID') {
                alert(`결제가 완료되었습니다. 현재 보유 스탬프는 ${Number(order.totalStamps || 0).toLocaleString('ko-KR')}개입니다.`);
                window.location.replace('/ad-order-history');
                return;
            }
            if (order?.status === 'WAITING') {
                alert('가상계좌가 발급되었습니다. 결제 내역에서 입금 계좌를 확인해주세요. 입금이 확인되면 스탬프가 자동으로 지급됩니다.');
                window.location.replace('/ad-order-history');
                return;
            }
            if (order?.status === 'FAILED' || order?.status === 'CANCELED') {
                alert('결제가 취소되었거나 실패했습니다.');
                return;
            }
            await new Promise((resolve) => setTimeout(resolve, STATUS_POLL_INTERVAL_MS));
        }
        alert('아직 결제 완료를 확인하지 못했습니다. 결제하셨다면 잠시 후 결제 내역을 확인해주세요.');
    };

    planList.addEventListener('click', (event) => {
        const button = event.target.closest('[data-stamp-plan]');
        const planCode = button?.dataset.stampPlan;
        if (!plans[planCode]) return;
        if (typeof Auth !== 'undefined' && !Auth.isAuthenticated()) {
            alert('로그인 후 스탬프를 구매할 수 있습니다.');
            window.location.href = '/login';
            return;
        }
        state.plan = planCode;
        renderPlanList();
        setStatus('무통장입금(가상계좌) 전용입니다. 입금이 확인되면 스탬프가 자동으로 지급됩니다.');
        renderPaymentSummary();
    });

    purchaseButton?.addEventListener('click', async () => {
        if (state.isSubmitting || !state.plan) return;
        state.isSubmitting = true;
        renderPaymentSummary();
        try {
            const order = await APIClient.post('/users/me/stamps/purchases', {
                planCode: state.plan,
                phone: phoneInput?.value.trim() || ''
            });
            window.location.href = order.payUrl;
        } catch (error) {
            state.isSubmitting = false;
            renderPaymentSummary();
            setStatus(error.message || '결제를 시작하지 못했습니다. 잠시 후 다시 시도해주세요.');
            if (error.data?.reasonCode === 'PHONE_REQUIRED') {
                phoneField?.classList.remove('hidden');
                phoneInput?.focus();
            } else {
                alert(paymentStatus?.textContent || error.message);
            }
        }
    });

    // 결제창에서 뒤로 가기로 돌아오면 버튼을 다시 사용할 수 있게 한다.
    window.addEventListener('pageshow', (event) => {
        if (!event.persisted) return;
        state.isSubmitting = false;
        renderPaymentSummary();
    });

    renderPlanList();
    if (typeof Auth !== 'undefined') Auth.restoreSessionIfNeeded().then(renderPlanList);
    checkReturnedPayment();
})();

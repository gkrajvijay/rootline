import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Leaf, Package, RotateCcw } from 'lucide-react';
import { catalog } from './catalog.js';
import { bottleOrdersByDate, bottleProgress, canContinueDemo, demoStorageKey, editBottleStart, indianDate, initialGuidance, initialState, isSameBottle, nextUnstartedRefill, readDemo, recordBottleStart, refillRemindersFor, scheduleNextBottle, screeningStatus, symptomGuidance, symptomsForBottle, timelineProgress } from './demo.js';
import { clearPhotos } from './photos.js';
import { DemoLabel, Home, ProductPage } from './storefront.jsx';
import { OrderPage, TimelinePage } from './care.jsx';
import './style.css';

function routeFromHash() {
  const hash = location.hash.slice(1) || '/';
  if (hash === '/routine' || hash === '/orders' || hash.startsWith('/orders/') || hash === '/what-to-expect') return '/order';
  const legacyGuidance = hash.match(/^\/what-to-expect\/(\d+)$/);
  if (legacyGuidance) return `/order/${legacyGuidance[1]}`;
  return hash;
}

function hasOtherMinoxidilOrder(product, { orders, minoxidilSku }) {
  if (product?.drug !== 'minoxidil') return false;
  // Older versions kept the minoxidil SKU even when its order was replaced.
  return Boolean(minoxidilSku && minoxidilSku !== product.id)
    || orders.some(({ productId }) => productId !== product.id && catalog[productId].drug === 'minoxidil');
}

function Header({ ordersCurrent, serumsCurrent, onReset }) {
  return <>
    <DemoLabel />
    <header className="site-header">
      <div className="wrap header-inner">
        <a className="brand" href="#/" aria-label="Rootline home"><span className="brand-mark"><Leaf size={19} aria-hidden="true" /></span>Rootline</a>
        <nav className="navigation" aria-label="Main navigation">
          <a className="serums-link" href="#/" aria-current={serumsCurrent}>Serums</a>
          <a href="#/order" aria-current={ordersCurrent}><Package size={17} aria-hidden="true" /> My orders</a>
        </nav>
        <button type="button" className="reset-button" onClick={onReset}><RotateCcw size={15} aria-hidden="true" /> Reset tracker</button>
      </div>
    </header>
  </>;
}

function App() {
  const [route, setRoute] = useState(routeFromHash);
  const [state, setState] = useState(readDemo);
  const [notice, setNotice] = useState('');
  const unsavedState = useRef(null);
  const placingOrder = useRef(false);

  useEffect(() => {
    function changeRoute() {
      setRoute(routeFromHash());
      window.scrollTo(0, 0);
    }
    function syncState(event) {
      if (event.key === demoStorageKey && !unsavedState.current) setState(readDemo());
    }
    addEventListener('hashchange', changeRoute);
    addEventListener('storage', syncState);
    return () => {
      removeEventListener('hashchange', changeRoute);
      removeEventListener('storage', syncState);
    };
  }, []);

  function updateDemo(update) {
    function commit() {
      const previous = unsavedState.current ?? readDemo();
      const next = update(previous);
      if (next !== previous) {
        try {
          localStorage.setItem(demoStorageKey, JSON.stringify(next));
          unsavedState.current = null;
        } catch {
          unsavedState.current = next;
          setNotice('Browser storage is unavailable. Changes may reset on reload.');
        }
      }
      setState(next);
      return next !== previous;
    }
    // Serialize updates so purchases in different tabs retain both orders.
    return navigator.locks ? navigator.locks.request(demoStorageKey, commit) : commit();
  }

  const eligibility = screeningStatus(state.safety);
  const [path, query] = route.split('?');
  const productId = path.startsWith('/products/') ? path.split('/')[2] : '';
  const selected = Object.hasOwn(catalog, productId) ? catalog[productId] : null;
  const refillId = new URLSearchParams(query).get('refill');
  const productJourneys = state.orders.filter((order) => !order.refillFor && order.productId === productId);
  const continuations = productJourneys.filter((order) => canContinueDemo(state.orders, order));
  const refillSource = state.orders.find((order) => String(order.id) === refillId && order.productId === productId);
  const refillTarget = productJourneys.find((order) => order.id === (refillSource?.refillFor ?? refillSource?.id));
  const isOrders = route === '/order' || route.startsWith('/order/');
  const openedOrder = state.orders.find((order) => route === `/order/${order.id}`);
  const currentOrder = state.orders.find((order) => order.id === openedOrder?.refillFor) ?? openedOrder;
  const latestProductOrder = state.orders.find((order) => order.productId === productId);
  const productTracker = refillTarget ?? state.orders.find((order) => order.id === latestProductOrder?.refillFor) ?? latestProductOrder;
  const productBottle = productTracker && bottleProgress(productTracker.guidance);
  const needsDoctor = symptomGuidance(symptomsForBottle(productTracker?.guidance, productBottle?.start));
  const onSafetyAnswer = (key, answer) => updateDemo((previous) => ({
    ...previous,
    safety: { ...previous.safety, [key]: answer },
  }));

  function updateGuidance(update) {
    return updateDemo((previous) => {
      const order = previous.orders.find((item) => item.id === currentOrder.id);
      if (!order) return previous;
      const guidance = update(order.guidance);
      if (guidance === order.guidance) return previous;
      return { ...previous, orders: previous.orders.map((item) => item.id === order.id ? { ...item, guidance } : item) };
    });
  }

  function saveStart(date, expectedBottle) {
    return updateDemo((previous) => {
      const tracker = previous.orders.find((order) => order.id === currentOrder.id);
      if (!tracker) return previous;
      const today = indianDate();
      if (expectedBottle) {
        const pending = nextUnstartedRefill(previous.orders, tracker);
        if (pending?.id !== openedOrder.id || bottleProgress(tracker.guidance, today)?.nextRefill) return previous;
      } else if (openedOrder.id !== tracker.id || tracker.guidance.startDate) {
        return previous;
      }
      let guidance = recordBottleStart(tracker.guidance, date, expectedBottle, today);
      if (guidance === tracker.guidance) return previous;
      const newlyScheduled = new Map();
      if (expectedBottle) {
        newlyScheduled.set(openedOrder.id, date);
      } else {
        const pending = previous.orders.filter((order) => order.refillFor === tracker.id && order.refillUseDate === null).reverse();
        for (const refill of pending) {
          const updated = scheduleNextBottle(guidance, today);
          if (updated === guidance) break;
          guidance = updated;
          newlyScheduled.set(refill.id, guidance.refillDates.at(-1));
        }
      }
      const orders = previous.orders.map((order) => {
        if (order.id === tracker.id) return { ...order, guidance };
        if (newlyScheduled.has(order.id)) return { ...order, refillUseDate: newlyScheduled.get(order.id) };
        return order;
      });
      return { ...previous, orders };
    });
  }

  function editStart(previousDate, date) {
    return updateDemo((previous) => {
      const tracker = previous.orders.find((order) => order.id === currentOrder.id);
      if (!tracker || bottleOrdersByDate(previous.orders, tracker).get(previousDate) !== openedOrder.id) return previous;
      const guidance = editBottleStart(tracker.guidance, previousDate, date);
      if (guidance === tracker.guidance) return previous;
      const orders = previous.orders.map((order) => {
        if (order.id === tracker.id) return { ...order, guidance };
        if (order.id === openedOrder.id) return { ...order, refillUseDate: date };
        return order;
      });
      return { ...previous, orders };
    });
  }

  async function buy(id, continuingOrderId) {
    if (placingOrder.current || !Object.hasOwn(catalog, id)) return;
    placingOrder.current = true;
    setNotice('');
    let newRefillId;
    try {
      const created = await updateDemo((previous) => {
        const order = { id: (previous.orders[0]?.id ?? 0) + 1, productId: id, guidance: initialGuidance };
        if (!continuingOrderId) return { ...previous, orders: [order, ...previous.orders] };
        const tracker = previous.orders.find((item) => item.id === continuingOrderId && item.productId === id && !item.refillFor);
        if (!tracker || !canContinueDemo(previous.orders, tracker)) return previous;
        const guidance = scheduleNextBottle(tracker.guidance);
        order.refillFor = tracker.id;
        order.refillUseDate = guidance !== tracker.guidance ? guidance.refillDates.at(-1) : null;
        newRefillId = order.id;
        const orders = previous.orders.map((item) => item.id === tracker.id ? { ...item, guidance } : item);
        return { ...previous, orders: [order, ...orders] };
      });
      if (created) location.hash = newRefillId ? `/order/${newRefillId}` : '/order';
      else setNotice('That journey can’t accept another refill. Choose a new order or another journey.');
    } finally {
      placingOrder.current = false;
    }
  }

  async function resetDemo() {
    if (!window.confirm('Clear all saved orders and tracker data in this browser?')) return;
    try {
      await clearPhotos();
      await updateDemo(() => initialState);
      setNotice('Tracker reset.');
      location.hash = '/';
    } catch {
      setNotice('The tracker could not reset because browser storage is unavailable.');
    }
  }

  return <>
    <Header ordersCurrent={isOrders ? (currentOrder ? 'location' : 'page') : undefined}
      serumsCurrent={route === '/' ? 'page' : productId ? 'location' : undefined} onReset={resetDemo} />
    {notice && <p className="global-notice wrap" role="status">{notice}</p>}
    {isOrders && !currentOrder ? <OrderPage orders={state.orders} eligibility={eligibility} />
      : currentOrder ? <TimelinePage key={openedOrder.id} order={currentOrder} viewOrder={openedOrder} safety={state.safety} eligibility={eligibility}
        pendingRefillId={nextUnstartedRefill(state.orders, currentOrder)?.id}
        bottleOrders={bottleOrdersByDate(state.orders, currentOrder)}
        canOrderRefill={canContinueDemo(state.orders, currentOrder)}
        setPreviewDay={(previewDay, bottle) => updateGuidance((guidance) => {
          const progress = timelineProgress(guidance);
          if (!isSameBottle(bottle, progress)) return guidance;
          if (bottle.planned) {
            const reminders = refillRemindersFor(guidance, progress);
            return { ...guidance, plannedRefillPreview: { start: bottle.start, day: previewDay, remindedThrough: reminders.preview } };
          }
          return { ...guidance, previewDay, previewBottle: bottle.bottle };
        })}
        onSaveStart={saveStart} onEditStart={editStart}
        onExitPreview={() => updateGuidance((guidance) => ({ ...guidance, previewDay: null, previewPlannedRefill: false }))}
        onPreviewRefill={() => updateGuidance((guidance) => ({ ...guidance, previewPlannedRefill: true }))}
        onReminderHandled={(reminder) => updateGuidance((guidance) => {
          const progress = timelineProgress(guidance);
          if (!isSameBottle(reminder, progress)) return guidance;
          const reminders = refillRemindersFor(guidance, progress);
          const { threshold, source } = reminder;
          if (reminders[source] >= threshold) return guidance;
          if (progress.planned) {
            return { ...guidance, plannedRefillPreview: { start: progress.start, day: progress.day, remindedThrough: threshold } };
          }
          return { ...guidance, refillReminders: { ...reminders, [source]: threshold } };
        })}
        onSymptomAnswer={(bottle, key, answer) => updateGuidance((guidance) => {
          const progress = bottleProgress(guidance);
          if (!progress?.started || !isSameBottle(bottle, progress)) return guidance;
          const answers = symptomsForBottle(guidance, bottle.start);
          return { ...guidance, symptomsByStart: { ...guidance.symptomsByStart, [bottle.start]: { ...answers, [key]: answer } } };
        })} />
      : productId ? <ProductPage key={route} product={selected} eligibility={eligibility} safety={state.safety} onSafetyAnswer={onSafetyAnswer} needsDoctor={needsDoctor}
        refillFor={refillTarget?.id} returnOrderId={refillSource?.id} continuations={continuations} hasPriorOrders={productJourneys.length > 0}
        hasOtherMinoxidilOrder={hasOtherMinoxidilOrder(selected, state)} onBuy={buy} />
      : <Home />}
    <footer className="site-footer"><div className="wrap"><a className="brand" href="#/">Rootline</a></div></footer>
  </>;
}

createRoot(document.getElementById('root')).render(<App />);

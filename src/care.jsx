import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Bell, CalendarDays, PackageCheck, PackageOpen, Pencil, SlidersHorizontal } from 'lucide-react';
import { catalog } from './catalog.js';
import { bottleDateBounds, bottlePreviewLimit, bottleProgress, canEditRefillDate, crossedRefillReminder, daysFromStart, demoMonthCount, demoRefillDates, demoReviewDays, demoTimeline, estimatedReviewDate, indianDate, isSameBottle, lastSelectableStartDate, phaseForDay, refillReminderDays, refillRemindersFor, symptomGuidance, symptomOptions, symptomsForBottle, timelineProgress } from './demo.js';
import { ProductImage } from './storefront.jsx';

function PageTitle({ title, text, tag }) {
  return <div className="page-title">
    {tag && <span className="treatment-tag">{tag}</span>}
    <h1>{title}</h1>
    {text && <p className="summary">{text}</p>}
  </div>;
}

function DemoSlider({ day, bottleDays, month, productName, nextReminderDay, disabled, reachedReview, offersRefill, reviewPreviewDay, previewing, hasScheduledRefill, onExitPreview, onPreviewRefill, onChange, onJump }) {
  return <section className="demo-slider" aria-label="Simulated usage time">
    <div className="slider-title">
      <label htmlFor="demo-days"><SlidersHorizontal size={18} aria-hidden="true" /> Preview progress</label>
      <div className="preview-tools">
        <output htmlFor="demo-days">Day {day}</output>
        {previewing ? <button className="text-action" type="button" onClick={onExitPreview}>Exit preview</button>
          : hasScheduledRefill && <button className="text-action" type="button" onClick={onPreviewRefill}>Preview refill</button>}
      </div>
    </div>
    <p className="control-hint" id="preview-hint">{disabled ? 'Save a start date to unlock the preview.' : 'Preview the days elapsed for this bottle. Your saved dates stay the same.'}</p>
    <input id="demo-days" type="range" min="0" max={bottleDays} value={day} aria-describedby="preview-hint" disabled={disabled}
      aria-valuetext={`Day ${day}`} onChange={(event) => onChange(Number(event.target.value))} />
    <div className="slider-scale"><span>Day 0</span><span>Day {bottleDays}</span></div>
    {!reachedReview && offersRefill && (nextReminderDay ? <div className="refill-shortcut">
      <button className="button secondary" type="button" aria-describedby="refill-preview-hint" onClick={onJump} disabled={disabled}>Jump to Day {nextReminderDay}</button>
      <p className="control-hint" id="refill-preview-hint">Opens the next refill reminder.</p>
    </div> : <p className="control-hint refill-shortcut" role="status">Final refill reminder shown for Month {month} of {productName}.</p>)}
    {!reachedReview && reviewPreviewDay && <div className="refill-shortcut">
      <button className="button secondary" type="button" onClick={() => onChange(reviewPreviewDay)}>Preview 3-month check-in</button>
    </div>}
    <p className="control-hint demo-cycle-note">This {demoMonthCount}-month tracker starts with a {bottlePreviewLimit}-day estimate per bottle. Actual timing can vary.</p>
  </section>;
}

const dateFormat = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'UTC' });

function DisplayDate({ date }) {
  return <time dateTime={date}>{dateFormat.format(new Date(date))}</time>;
}

function JourneyProgressBar({ reviewDate, reviewDays, days }) {
  const elapsed = `${Math.min(days, reviewDays)} of ${reviewDays} days elapsed`;
  return <div className="journey-progress">
    <label htmlFor="journey-progress">Journey progress</label>
    <progress id="journey-progress" max={reviewDays} value={Math.min(days, reviewDays)}
      aria-valuetext={elapsed} />
    <div className="journey-progress-details">
      <span>{elapsed}</span>
      <span>Results check-in <DisplayDate date={reviewDate} /></span>
    </div>
  </div>;
}

function BottleDateForm({ guidance, progress, today, viewOrder, bottleOrders, pendingRefillId, onSave, onEdit }) {
  const [editing, setEditing] = useState(null);
  const [status, setStatus] = useState('');
  const [saving, setSaving] = useState(false);
  const editTrigger = useRef(null);
  const startDates = progress ? [guidance.startDate, ...demoRefillDates(guidance)] : [];
  const assumedDates = guidance.assumedRefillDates ?? [];
  const editingDate = bottleOrders.get(editing) === viewOrder.id ? editing : null;
  const needsFirstDate = !progress && !viewOrder.refillFor;
  const canAdd = pendingRefillId === viewOrder.id && progress?.started && !progress.nextRefill && canEditRefillDate(guidance, today);
  const adding = canAdd && editing === 'add';
  const bounds = editingDate ? bottleDateBounds(guidance, editingDate, today) : adding ? {
    min: estimatedReviewDate(progress.start, { days: 1 }),
    max: estimatedReviewDate(guidance.startDate, { days: demoReviewDays - 1 }),
  } : { max: lastSelectableStartDate(today) };

  function beginEdit(selection, event) {
    editTrigger.current = event.currentTarget;
    setEditing(selection);
    setStatus('');
  }

  function closeEditor() {
    setEditing(null);
    requestAnimationFrame(() => editTrigger.current?.focus());
  }

  async function submit(event) {
    event.preventDefault();
    if (saving || (!needsFirstDate && !editingDate && !adding)) return;
    const date = new FormData(event.currentTarget).get('bottleStart');
    if (editingDate === date && !assumedDates.includes(date)) {
      closeEditor();
      return;
    }
    setSaving(true);
    try {
      const saved = editingDate ? await onEdit(editingDate, date) : await onSave(date, adding ? progress.month : 0);
      setStatus(saved ? 'Date saved.' : 'Check the date and try again.');
      if (saved) closeEditor();
    } finally {
      setSaving(false);
    }
  }

  const dateInput = <div className="date-editor">
    <label className="field">
      {editingDate ? 'Start date' : adding ? 'When did you start using the refill?' : 'When did you start using it?'}
      <input key={editing ?? 'first'} name="bottleStart" type="date" min={bounds?.min} max={bounds?.max}
        defaultValue={editingDate ?? ''} autoFocus={editing !== null} required onChange={() => setStatus('')} />
    </label>
    <div className="actions">
      <button type="submit" className="button primary" disabled={saving}>{progress ? 'Save date' : 'Save start date'}</button>
      {progress && <button type="button" className="text-action" disabled={saving} onClick={() => {
        setStatus('');
        closeEditor();
      }}>Cancel</button>}
    </div>
  </div>;

  return <form className="start-date refill-date" onSubmit={submit}>
    <h2 className="saved-dates-heading"><CalendarDays size={19} aria-hidden="true" /> Bottle start dates</h2>
    {pendingRefillId && (needsFirstDate || canAdd) && <p className="refill-confirmation" role="status">Refill ordered. Save a start date to finish scheduling it.</p>}
    {!progress && viewOrder.refillFor && <p className="control-hint">Set Month 1’s start date on the <a href={`#/order/${viewOrder.refillFor}`}>original order</a> to schedule this refill.</p>}
    {startDates.some((date) => assumedDates.includes(date)) && <p className="control-hint">Refill dates start with a {bottlePreviewLimit}-day estimate. Edit a date to record when you actually started that bottle.</p>}
    {needsFirstDate && dateInput}
    {progress && <ol className="bottle-dates">
      {startDates.map((date, index) => {
        const symptoms = symptomsForBottle(guidance, date);
        const concerns = symptomOptions.filter(([key]) => symptoms[key] === 'yes').map(([, label]) => label);
        const nextStart = startDates[index + 1];
        const month = index + 1;
        const owner = bottleOrders.get(date);
        return <li key={month}>
          <div className="bottle-date-row">
            <div>
              <p className="bottle-date-label">Month {month} · {assumedDates.includes(date) ? 'Estimated start' : date > today ? 'Scheduled' : 'Started'}</p>
              <DisplayDate date={date} />
              {nextStart && <p className="control-hint">{daysFromStart(date, nextStart)} days before the next refill</p>}
              {concerns.length > 0 && <p className="control-hint">{concerns.join(' · ')}</p>}
            </div>
            {owner === viewOrder.id ? <button type="button" className="text-action" aria-label={`Edit Month ${month} start date`} aria-expanded={editingDate === date}
              disabled={saving} onClick={(event) => beginEdit(date, event)}><Pencil size={14} aria-hidden="true" /> Edit</button>
              : owner && <a className="text-action" href={`#/order/${owner}`} aria-label={`Open Month ${month} order #${owner}`}>Order #{owner}</a>}
          </div>
          {editingDate === date && dateInput}
        </li>;
      })}
    </ol>}
    {adding && dateInput}
    {canAdd && !adding && !editingDate && <button type="button" className="text-action add-refill-date" onClick={(event) => beginEdit('add', event)}>Add refill date</button>}
    {status && <p className="refill-confirmation" role="status">{status}</p>}
  </form>;
}

function BottleConcerns({ month, symptoms, advice, earlyNoChange, reviewDate, onChange }) {
  return <section className="panel symptom-check" aria-labelledby="concerns-heading">
    <h2 id="concerns-heading">Is something wrong?</h2>
    <fieldset className="bottle-concerns">
      <legend className="control-hint">Month {month} · Select any concerns if they apply.</legend>
      <div className="questions">
        {symptomOptions.map(([key, label]) => <div className="answers question" key={key}>
          <label><input type="checkbox" checked={symptoms[key] === 'yes'}
            onChange={(event) => onChange(key, event.target.checked)} /> {label}</label>
        </div>)}
      </div>
    </fieldset>
    {advice && <p className="doctor-alert" role="alert">{advice}</p>}
    {earlyNoChange && <p className="control-hint concern-feedback" role="status">Visible changes can take time. Your results check-in is <DisplayDate date={reviewDate} />.</p>}
  </section>;
}

function ReviewCheckIn({ headingRef, symptoms, advice, onResult }) {
  return <section className="panel review-check-in" aria-labelledby="review-heading">
    <p className="review-kicker">3-month results check-in</p>
    <h2 id="review-heading" ref={headingRef} tabIndex={-1}>Have you noticed any visible change?</h2>
    <div className="actions">
      <button className="button secondary" type="button" aria-pressed={symptoms.noChange === 'no'}
        onClick={() => onResult('no')}>Yes, I see a change</button>
      <button className="button secondary" type="button" aria-pressed={symptoms.noChange === 'yes'}
        onClick={() => onResult('yes')}>No visible change</button>
    </div>
    {advice && <p className="doctor-alert" role="alert">{advice}</p>}
    {!advice && symptoms.noChange === 'no' && <p className="control-hint" role="status">Visible change saved to your tracker.</p>}
  </section>;
}

function RefillReminder({ reminder, reviewDays, notice, canRefill, productId, orderId, onClose }) {
  const dialog = useRef(null);
  const dismiss = useRef(null);
  useEffect(() => {
    if (reminder && !dialog.current.open) {
      dialog.current.showModal();
      dismiss.current.focus();
    }
    if (!reminder && dialog.current.open) dialog.current.close();
  }, [reminder]);
  const remaining = reviewDays - (reminder?.days ?? 0);
  const timeLeft = `${remaining} ${remaining === 1 ? 'day' : 'days'}`;

  return <dialog className="refill-dialog" ref={dialog} aria-labelledby="refill-title" onCancel={(event) => {
    event.preventDefault();
    onClose();
  }}>
    <span className="green-icon" aria-hidden="true"><Bell size={23} /></span>
    <h2 id="refill-title">Your product is almost finished</h2>
    {reminder && <p className="control-hint">Month {reminder.bottle} · {reminder.threshold === bottlePreviewLimit
      ? `Day ${reminder.threshold} · Final refill reminder` : `Day ${reminder.threshold} refill reminder`}</p>}
    {reminder && canRefill && <p className="refill-progress">
      <strong>You’ve reached Journey Day {reminder.days}.</strong>{' '}
      <span><strong>{timeLeft}</strong> to your results check-in.</span>
    </p>}
    <p className="refill-stage">{notice || reminder?.phase.text}</p>
    <div className="actions">
      {canRefill && <a className="button primary" href={`#/products/${productId}?refill=${orderId}`}
        onClick={onClose}>Buy again</a>}
      <button className="button secondary" type="button" onClick={onClose} ref={dismiss}>Not now</button>
    </div>
  </dialog>;
}

function OrderCard({ order, eligibility }) {
  const product = catalog[order.productId];
  return <section className="panel order-card" aria-labelledby={`order-${order.id}`}>
    <div className="order-product">
      <ProductImage product={product} />
      <div className="order-details">
        <h2 id={`order-${order.id}`}><PackageCheck size={16} aria-hidden="true" /> Order #{order.id}</h2>
        <a href={`#/products/${product.id}`}>{product.name}</a>
        <p>{order.refillFor ? `Refill for order #${order.refillFor}` : product.type} · ₹0</p>
      </div>
    </div>
    <a className="button primary" href={`#/order/${order.id}`}>See what to expect <ArrowRight size={17} aria-hidden="true" /></a>
    {eligibility === 'doctor' && <p className="doctor-alert">See a doctor before using hair-loss products.</p>}
  </section>;
}

export function OrderPage({ orders, eligibility }) {
  return <main className="wrap page orders-page">
    <PageTitle title="My orders" text="Open an order to see its timeline, record start dates, or review refills." />
    {orders.length ? <div className="order-list">
      {orders.map((order) => <OrderCard key={order.id} order={order} eligibility={eligibility} />)}
    </div> : <section className="panel order-empty">
      <span className="green-icon" aria-hidden="true"><PackageOpen size={24} /></span>
      <h2>No orders yet</h2>
      <p>Your serum tracker appears here after you place a ₹0 order.</p>
      <a className="button primary" href="#/">View serums <ArrowRight size={17} aria-hidden="true" /></a>
    </section>}
  </main>;
}

export function TimelinePage({ order, viewOrder, safety, eligibility, pendingRefillId, bottleOrders, canOrderRefill, setPreviewDay, onSaveStart, onEditStart, onExitPreview, onPreviewRefill, onReminderHandled, onSymptomAnswer }) {
  const phaseHeading = useRef(null);
  const reviewHeading = useRef(null);
  const revealReview = useRef(false);
  const lastPreviewDay = useRef(null);
  const lastHandled = useRef(null);
  const [pendingReminder, setReminder] = useState(null);
  const [today, setToday] = useState(indianDate);
  useEffect(() => {
    const updateToday = () => setToday(indianDate());
    const interval = window.setInterval(updateToday, 60_000);
    document.addEventListener('visibilitychange', updateToday);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', updateToday);
    };
  }, []);
  const product = catalog[order.productId];
  const { startDate, refillDates, prescribedTimeline } = order.guidance;
  const stages = useMemo(() => demoTimeline(product, { startDate, refillDates }), [product, startDate, refillDates]);
  const isMinoxidil = product.drug === 'minoxidil';
  const active = bottleProgress(order.guidance, today);
  const progress = timelineProgress(order.guidance, active);
  const { days = 0, month, day, offset = 0, recorded, start, planned, followingStart, bottleDays = bottlePreviewLimit } = progress ?? {};
  const firstStart = order.guidance.startDate;
  const reviewDays = demoReviewDays;
  const reviewDate = progress && estimatedReviewDate(firstStart, { days: reviewDays });
  const reachedReview = Boolean(active?.started && (today >= reviewDate || days >= reviewDays));
  const offersRefill = canOrderRefill && !followingStart && offset + bottleDays < reviewDays;
  const reviewPreviewDay = active?.started && offset < reviewDays && offset + bottleDays >= reviewDays ? reviewDays - offset : null;
  const handled = refillRemindersFor(order.guidance, progress);
  const reminder = offersRefill && !reachedReview && isSameBottle(pendingReminder, progress) ? pendingReminder : null;
  const justHandled = isSameBottle(lastHandled.current, progress) ? lastHandled.current : null;
  const recordedThrough = Math.max(handled.recorded, justHandled?.source === 'recorded' ? justHandled.threshold : 0);
  const previewThrough = Math.max(recordedThrough, handled.preview, justHandled?.source === 'preview' ? justHandled.threshold : 0);
  const nextReminderDay = refillReminderDays.find((threshold) => threshold > previewThrough);
  const sliderDay = recorded ? (month > 1 ? 1 : 0) : Math.min(day ?? 0, bottleDays);
  useEffect(() => {
    lastPreviewDay.current = sliderDay;
  }, [sliderDay, month, start, planned]);
  const phase = phaseForDay(days, stages);
  const symptoms = symptomsForBottle(order.guidance, active?.start);
  const safetyAdvice = symptomGuidance(symptoms);
  const needsDoctor = Boolean(safetyAdvice);
  const advice = safetyAdvice || symptomGuidance(symptoms, reachedReview);
  const ageIsOnlyConcern = safety.minor === 'yes' && safety.medical === 'no' && safety.acute === 'no';
  const canViewPrescribedTimeline = isMinoxidil && prescribedTimeline && ageIsOnlyConcern && !needsDoctor;
  const doctorNotice = 'See a doctor before using hair-loss products.';
  const awaitingDoctor = eligibility === 'doctor' && !canViewPrescribedTimeline;
  const showGuidance = Boolean(progress) && !needsDoctor && !awaitingDoctor;
  const showEarlyConcern = symptoms.noChange === 'yes' && !reachedReview && !needsDoctor && !awaitingDoctor;
  const concernAdvice = advice || (symptoms.noChange === 'yes' && awaitingDoctor ? doctorNotice : '');
  const refillNotice = safetyAdvice || (awaitingDoctor ? doctorNotice : '');

  useEffect(() => {
    if (!offersRefill || !recorded || !showGuidance || reminder || reachedReview || !refillReminderDays.includes(day) || day <= recordedThrough) return;
    setReminder({ phase, days, threshold: day, bottle: month, start, source: 'recorded' });
  }, [day, days, month, offersRefill, phase, reachedReview, recorded, recordedThrough, reminder, showGuidance, start]);

  useEffect(() => {
    if (!reachedReview || !revealReview.current) return;
    revealReview.current = false;
    reviewHeading.current?.focus({ preventScroll: true });
    reviewHeading.current?.scrollIntoView({ block: 'start' });
  }, [reachedReview]);

  function previewDay(next, openReminder = false) {
    if (!progress) return;
    const previous = lastPreviewDay.current ?? sliderDay;
    lastPreviewDay.current = next;
    const previewDays = offset + next;
    const reachesReview = active?.started && previewDays >= reviewDays;
    if (reachesReview && !reachedReview) revealReview.current = true;
    setPreviewDay(next, { bottle: month, start, planned });
    if (!offersRefill || reachesReview || today >= reviewDate) return;
    const threshold = openReminder ? next : crossedRefillReminder(previous, next, previewThrough);
    if (threshold) {
      setReminder({ phase: phaseForDay(previewDays, stages), days: previewDays, threshold, bottle: month, start, planned, source: 'preview' });
    }
  }

  function finishReminder() {
    if (!reminder) return;
    lastHandled.current = reminder;
    onReminderHandled(reminder);
    setReminder(null);
  }

  async function saveStart(date, expectedBottle) {
    const saved = await onSaveStart(date, expectedBottle);
    setToday(indianDate());
    return saved;
  }

  async function editStart(previousDate, date) {
    const saved = await onEditStart(previousDate, date);
    setToday(indianDate());
    return saved;
  }

  async function updateConcern(key, checked) {
    const saved = await onSymptomAnswer({ bottle: active.month, start: active.start }, key, checked ? 'yes' : null);
    if (saved && key === 'noChange' && checked && !reachedReview && !needsDoctor && !awaitingDoctor) {
      phaseHeading.current?.focus({ preventScroll: true });
      phaseHeading.current?.scrollIntoView({ block: 'start' });
    }
  }

  return <main className="wrap page tracker-page">
    <a className="back-link" href="#/order"><ArrowLeft size={17} aria-hidden="true" /> Back to my orders</a>
    <div className="tracker-title">
      <PageTitle tag={isMinoxidil ? 'Treatment (active ingredient)' : undefined}
        title="What to expect" text={`${product.name} · Order #${viewOrder.id}`} />
      <ProductImage product={product} />
    </div>
    {awaitingDoctor && !needsDoctor && <p className="doctor-alert tracker-safety" role="alert">{doctorNotice}</p>}
    <div className="timeline-layout">
      <div className="timeline-progress-column">
        <section className={`panel phase-card${progress ? '' : ' phase-empty'}`} aria-label="Current phase">
          {!progress ? <>
            <span className="green-icon" aria-hidden="true"><CalendarDays size={23} /></span>
            <h2>{viewOrder.refillFor ? 'Set Month 1’s date to begin tracking' : 'Save your start date to begin tracking'}</h2>
            <p className="phase-copy">Your timeline and refill reminders use the day you start each bottle.</p>
          </> : <>
            <div className="phase-heading">
              <div>
                <strong className="journey-position" aria-live="polite">Month {reachedReview ? demoMonthCount : month} · Journey Day {reachedReview ? reviewDays : days}</strong>
                <span className="bottle-position">Bottle Day {Math.min(day, bottleDays)} <span aria-hidden="true">·</span> <span className="progress-mode">{planned ? 'Refill preview' : recorded ? (progress.started ? 'From saved dates' : 'Scheduled start') : 'Progress preview'}</span></span>
              </div>
            </div>
            <div className="phase-dates">
              <span>{firstStart > today ? 'Journey starts' : 'Journey started'} <DisplayDate date={firstStart} /></span>
              {month > 1 && <span>{planned ? 'Refill scheduled for' : 'Current bottle started'} <DisplayDate date={start} /></span>}
              {!planned && active.nextRefill && <span>Next refill starts <DisplayDate date={active.nextRefill} /></span>}
            </div>
            <JourneyProgressBar reviewDate={reviewDate} reviewDays={reviewDays} days={days} />
            <div className="phase-body">
              <h2 ref={phaseHeading} tabIndex={-1} aria-describedby={showEarlyConcern ? 'early-progress-note' : undefined}>{phase.label}</h2>
              {showEarlyConcern && <p className="phase-copy early-progress-note" id="early-progress-note" role="status">
              Visible changes can take time. Your results check-in is <DisplayDate date={reviewDate} />.
              </p>}
              {showGuidance && <p className="phase-copy">{phase.text}</p>}
              {canViewPrescribedTimeline && <p className="phase-copy">Follow the instructions from the doctor who prescribed your treatment.</p>}
              <span className="review-label">To be reviewed by a dermatologist</span>
            </div>
          </>}
        </section>
        {reachedReview && <ReviewCheckIn headingRef={reviewHeading} symptoms={symptoms} advice={advice}
          onResult={(answer) => onSymptomAnswer({ bottle: active.month, start: active.start }, 'noChange', answer)} />}
      </div>
      <div className="timeline-controls">
        <BottleDateForm guidance={order.guidance} progress={active} today={today} viewOrder={viewOrder} pendingRefillId={pendingRefillId} bottleOrders={bottleOrders}
          onSave={saveStart} onEdit={editStart} />
        <DemoSlider day={sliderDay} bottleDays={bottleDays} month={month} productName={product.name} nextReminderDay={nextReminderDay} disabled={!progress}
          reachedReview={reachedReview} offersRefill={offersRefill} reviewPreviewDay={reviewPreviewDay} previewing={Boolean(progress && !recorded)}
          hasScheduledRefill={Boolean(active?.nextRefill)} onExitPreview={onExitPreview} onPreviewRefill={onPreviewRefill} onChange={previewDay}
          onJump={() => previewDay(nextReminderDay, true)} />
      </div>
    </div>
    {progress && <section className="all-phases">
      <div className="section-title"><h2>Timeline at a glance</h2><span className="review-label">To be reviewed by a dermatologist</span></div>
      <div className="phase-grid">{stages.map((item, index) => <article className={`panel phase-tile${phase === item ? ' current' : ''}`} key={item.fromDay} aria-current={phase === item ? 'step' : undefined}>
        {phase === item && <p className="current-label">Current phase</p>}
        <h3>{item.label}</h3>
        <p className="phase-date">From <DisplayDate date={estimatedReviewDate(firstStart, { days: item.fromDay })} /></p>
        {(showGuidance || index === stages.length - 1) && <p>{item.text}</p>}
      </article>)}</div>
    </section>}
    {active?.started && <BottleConcerns month={active.month} symptoms={symptoms} advice={concernAdvice} earlyNoChange={showEarlyConcern} reviewDate={reviewDate} onChange={updateConcern} />}
    <RefillReminder reminder={reminder} reviewDays={reviewDays} notice={refillNotice} canRefill={!needsDoctor && (eligibility !== 'doctor' || showGuidance)}
      productId={product.id} orderId={viewOrder.id} onClose={finishReminder} />
  </main>;
}

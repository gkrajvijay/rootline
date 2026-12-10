import { useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, ChevronDown, Clock3, FileText, ShieldCheck } from 'lucide-react';
import { catalog, serums } from './catalog.js';
import { demoDisclaimer, hasCompletedScreening, safetyQuestions } from './demo.js';

export function DemoLabel() {
  return <div className="demo-label"><div className="wrap">{demoDisclaimer}</div></div>;
}

export function YesNo({ questions, answers, onAnswer }) {
  return <div className="questions">
    {questions.map(([key, label]) => <fieldset className="question" key={key}>
      <legend>{label}</legend>
      <div className="answers">
        {['yes', 'no'].map((answer) => <label key={answer}>
          <input type="radio" name={key} value={answer} checked={answers[key] === answer}
            onChange={() => onAnswer(key, answer)} />
          <span>{answer === 'yes' ? 'Yes' : 'No'}</span>
        </label>)}
      </div>
    </fieldset>)}
  </div>;
}

export function SafetyCheck({ answers, onAnswer }) {
  return <div className="safety-check">
    <YesNo questions={safetyQuestions} answers={answers} onAnswer={onAnswer} />
  </div>;
}

export function ProductImage({ product, className = '' }) {
  return <div className={`product-image ${className}`}><img src={product.image} alt={product.name} decoding="async" /></div>;
}

export function Home() {
  return <main className="wrap home-page">
    <section className="hero">
      <div className="hero-copy">
        <h1>Know what <em>to expect.</em></h1>
        <p>Find out who each scalp serum may suit, then track your progress and know when to ask for help.</p>
        <div className="actions">
          <a className="button primary" href="#serums" onClick={(event) => {
            event.preventDefault();
            const heading = document.getElementById('serums');
            heading?.focus({ preventScroll: true });
            heading?.scrollIntoView({ block: 'start' });
          }}>Browse serums <ArrowDown size={17} aria-hidden="true" /></a>
          <a className="button secondary" href="#/order">My orders <ArrowRight size={17} aria-hidden="true" /></a>
        </div>
      </div>
      <div className="hero-product">
        <ProductImage product={catalog.serum} />
      </div>
    </section>
    <section className="home-products" aria-labelledby="serums">
      <div className="section-title"><h2 id="serums" tabIndex={-1}>Scalp serums</h2><p>Compare who they may suit and how to use them.</p></div>
      <div className="product-grid">
        {serums.map((product) => <article className="product-card" key={product.id}>
          <a href={`#/products/${product.id}`} aria-label={`View ${product.name}`}>
            <ProductImage product={product} />
            <div className="product-card-copy">
              <p>{product.type}</p>
              <h3>{product.name}</h3>
              <div className="price-action"><strong>₹0</strong><span className="view-product">View serum <ArrowUpRight size={16} aria-hidden="true" /></span></div>
            </div>
          </a>
        </article>)}
      </div>
    </section>
  </main>;
}

function ApplicationSteps({ steps }) {
  return <ol className="step-grid">
    {steps.map(({ title, text, picture }, index) => <li className="step" key={title}>
      <div className="step-picture">
        {picture === 'clock' ? <Clock3 size={46} strokeWidth={1.45} aria-hidden="true" /> : <img src={`/images/${picture}.webp`} alt="" />}
      </div>
      <strong>{title}</strong><p>{text}</p>
      {index < steps.length - 1 && <span className="step-flow" aria-hidden="true"><ArrowRight size={15} /></span>}
    </li>)}
  </ol>;
}

function HowTo({ product }) {
  return <section className="how-to">
    <div className="section-title"><h2>How to use</h2><a className="source-link" href={product.source} target="_blank" rel="noreferrer">Man Matters product directions <ArrowUpRight size={15} /></a></div>
    {product.applicationMethods ? <>
      <p className="summary">Use the applicator your clinician recommends. Wash your hands after applying.</p>
      {product.applicationMethods.map(({ title, steps }) => <div className="application-method" key={title}>
        <h3>{title}</h3>
        <ApplicationSteps steps={steps} />
      </div>)}
    </> : <ApplicationSteps steps={product.steps} />}
  </section>;
}

const labelFields = [
  ['ingredients', 'Ingredients'],
  ['activeIngredientAndStrength', 'Active ingredient and strength'],
  ['warnings', 'Warnings'],
  ['howToUse', 'How to use'],
];

const defaultSuitabilityCautions = [
  {
    title: 'Sudden or patchy hair loss',
    term: 'possible alopecia areata',
    text: 'Get the cause checked first.',
  },
  {
    title: 'Hair loss from tight hairstyles',
    term: 'traction alopecia',
    text: 'A clinician can advise on next steps.',
  },
  {
    title: 'Scarred spots',
    term: 'scarring alopecia',
    text: 'Seek an assessment before you treat them.',
  },
  {
    title: 'Stress-related shedding',
    term: 'telogen effluvium',
    text: 'A clinician can check what triggered it.',
  },
];

function IngredientsLabel({ label }) {
  return <details className="fit-card product-label-details">
    <summary><span className="summary-label"><FileText size={19} aria-hidden="true" /> Ingredients and label</span><ChevronDown size={20} aria-hidden="true" /></summary>
    <dl className="fit-content label-fields">
      {labelFields.map(([key, title]) => <div key={key}>
        <dt>{title}</dt>
        <dd>{label?.[key] ?? '[copy from product label]'}</dd>
      </div>)}
    </dl>
  </details>;
}

function PurchaseForm({ product, onBuy, refillFor, continuations, hasPriorOrders, hasOtherMinoxidilOrder }) {
  const linkedJourney = continuations.find(({ id }) => id === refillFor);
  const [kind, setKind] = useState(linkedJourney ? 'continuing' : '');
  const [journeyId, setJourneyId] = useState(linkedJourney?.id ?? continuations[0]?.id ?? '');
  const continuing = kind === 'continuing' && continuations.length > 0;
  const journey = continuations.find(({ id }) => id === journeyId);

  return <form className="buy-block" onSubmit={(event) => {
    event.preventDefault();
    onBuy(product.id, continuing ? journeyId : null);
  }}>
    {hasOtherMinoxidilOrder && <p className="doctor-alert">
      You’ve previously ordered another product with minoxidil. Avoid using both on the same person unless a clinician advises it.
    </p>}
    {continuations.length > 0 && <fieldset className="purchase-choice">
      <legend>How should we track this purchase?</legend>
      <label>
        <input type="radio" name="purchaseKind" value="continuing" required checked={continuing} onChange={() => {
          if (!journey) setJourneyId(continuations[0].id);
          setKind('continuing');
        }} />
        <span><strong>Continuing purchase</strong><small>Keep your start date and progress.</small></span>
      </label>
      {continuing && continuations.length > 1 && <label className="purchase-journey">Choose a journey
        <select value={journey ? journeyId : ''} required onChange={(event) => setJourneyId(Number(event.target.value))}>
          <option value="" disabled>Select an order</option>
          {continuations.map(({ id }) => <option key={id} value={id}>Order #{id}</option>)}
        </select>
      </label>}
      {continuing && continuations.length === 1 && journey && <p className="control-hint purchase-journey-hint">Continuing order #{journey.id}.</p>}
      <label>
        <input type="radio" name="purchaseKind" value="new" required checked={kind === 'new'} onChange={() => setKind('new')} />
        <span><strong>New order</strong><small>Start a separate journey at Day 0.</small></span>
      </label>
    </fieldset>}
    {hasPriorOrders && continuations.length === 0 && <p className="control-hint">Your earlier journeys have reached the 3-month tracking limit. This purchase starts a new journey at Day 0.</p>}
    <div className="buy-row">
      <div className="product-price"><strong>₹0</strong><span>No payment</span></div>
      <button className="button primary" type="submit" disabled={continuing && !journey}>Buy serum <ArrowRight size={19} aria-hidden="true" /></button>
    </div>
  </form>;
}

export function ProductPage({ product, eligibility, safety, onSafetyAnswer, needsDoctor, hasOtherMinoxidilOrder, onBuy, refillFor, returnOrderId, continuations, hasPriorOrders }) {
  const [editingSafety, setEditingSafety] = useState(false);
  const [gender, setGender] = useState('');
  const screeningComplete = hasCompletedScreening(safety);
  if (!product) return <main className="wrap page"><h1>Serum unavailable</h1><a className="button secondary" href="#/">View serums</a></main>;

  return <main className="wrap page product-page">
    <a className="back-link" href={refillFor ? `#/order/${returnOrderId ?? refillFor}` : '#/'}><ArrowLeft size={17} aria-hidden="true" /> {refillFor ? 'Back to my tracker' : 'Back to serums'}</a>
    <div className="product-detail">
      <ProductImage product={product} className="product-large" />
      <section className="product-intro">
        <h1>{product.name}</h1>
        {product.drug && <p className="summary">{product.description}</p>}
        <section className="product-kind" aria-label="What is this product?">
          <h2>What is this product?</h2>
          <p>{product.drug
            ? 'May suit adults with gradual scalp thinning if a clinician confirms the cause and approves this product.'
            : product.description}</p>
        </section>
        <details className="fit-card">
          <summary><span className="summary-label"><ShieldCheck size={20} aria-hidden="true" /> Is this for me?</span><ChevronDown size={20} aria-hidden="true" /></summary>
          <div className="fit-content">
            <p className="suitability-intro">{product.suitabilityIntro}</p>
            <div className="fit-cautions-heading">
              <h2>When this serum may not suit you</h2>
              <span className="fit-caution-tag">Not for me</span>
            </div>
            <ul>
              {(product.suitabilityCautions ?? defaultSuitabilityCautions).map(({ title, term, text }) => <li key={title}>
                <strong>{title}</strong>{term && <> <em>({term})</em></>}. {text}
              </li>)}
            </ul>
            <details className="doctor-check">
              <summary><span>Should you see a doctor first? <small>Optional check</small></span><ChevronDown size={17} /></summary>
              <div className="doctor-check-content">
                <p>A doctor can check what’s causing your hair loss and whether this serum is a good option for you.</p>
                <p>If you’re under 18, have a medical condition, or have sudden, patchy or painful hair loss, see a doctor first.</p>
                {!refillFor && (!screeningComplete || editingSafety) && <SafetyCheck answers={safety} onAnswer={onSafetyAnswer} />}
                {!refillFor && screeningComplete && <button type="button" className="text-action" onClick={() => setEditingSafety(!editingSafety)}>
                  {editingSafety ? 'Done' : 'Edit safety answers'}
                </button>}
                {product.maleFocused && <fieldset className="question safety-check">
                  <legend>Are you a man or a woman?</legend>
                  <div className="answers">
                    {[['man', 'A man'], ['woman', 'A woman']].map(([value, label]) => <label key={value}>
                      <input type="radio" name="gender" value={value} checked={gender === value} onChange={() => setGender(value)} />
                      {label}
                    </label>)}
                  </div>
                  {gender === 'woman' && <p className="doctor-alert" role="status">This serum is mainly intended for men. Ask a clinician about options that may suit you.</p>}
                </fieldset>}
                {needsDoctor ? <p className="doctor-alert" role="status">{needsDoctor}</p>
                  : eligibility === 'doctor' && <p className="doctor-alert" role="status">See a doctor before using hair-loss products.</p>}
              </div>
            </details>
          </div>
        </details>
        <PurchaseForm product={product} onBuy={onBuy} refillFor={refillFor} continuations={continuations}
          hasPriorOrders={hasPriorOrders} hasOtherMinoxidilOrder={hasOtherMinoxidilOrder} />
        <IngredientsLabel label={product.label} />
      </section>
    </div>
    <HowTo product={product} />
  </main>;
}

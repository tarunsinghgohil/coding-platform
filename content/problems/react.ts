import { defineProblems } from './define';

export default defineProblems([
  {
    id: 'react-state-quantity-picker',
    title: 'Bounded Quantity Picker',
    language: 'react',
    topics: ['state', 'events', 'conditional-rendering'],
    difficulty: 'easy',
    statement: `Build a \`QuantityPicker\` component that lets a shopper choose how many units of a product to buy.

Props (all optional):

- \`min\` — smallest allowed quantity, default \`0\`
- \`max\` — largest allowed quantity, default \`10\`
- \`initial\` — starting quantity, default \`min\`. If it is outside \`min\`..\`max\`, clamp it into that range.

Render:

- an element with \`data-testid="quantity"\` whose text is **only** the current number, e.g. \`3\`
- a button whose accessible name is \`Decrease\` (its text, or an \`aria-label\`) that lowers the quantity by 1
- a button whose accessible name is \`Increase\` that raises the quantity by 1

The quantity must never leave the \`min\`..\`max\` range. The \`Decrease\` button must be **disabled** when the quantity equals \`min\`, and the \`Increase\` button must be disabled when it equals \`max\`.`,
    objectives: [
      'Store a value with useState and update it from event handlers',
      'Derive disabled states from current state instead of storing them',
      'Clamp values to a valid range',
    ],
    inputOutput:
      'export default function QuantityPicker(props: { min?: number; max?: number; initial?: number }): JSX.Element',
    constraints: [
      'Only imports from "react" are available',
      'min <= max',
      'The quantity text must contain only the number',
    ],
    examples: [
      {
        input: '<QuantityPicker initial={3} min={1} max={5} />, then click Increase',
        output: 'quantity shows "4"',
      },
      {
        input: '<QuantityPicker initial={1} min={1} max={5} />',
        output: 'quantity shows "1" and the Decrease button is disabled',
        explanation: 'The quantity is already at the minimum.',
      },
      {
        input: '<QuantityPicker initial={20} max={5} />',
        output: 'quantity shows "5"',
        explanation: 'An initial value above max is clamped.',
      },
    ],
    starterCode: `import { useState } from 'react';

type QuantityPickerProps = { min?: number; max?: number; initial?: number };

export default function QuantityPicker({ min = 0, max = 10, initial }: QuantityPickerProps) {
  // TODO: keep the quantity in state and render the two buttons
  return <div>QuantityPicker goes here</div>;
}
`,
    evaluation: { kind: 'react', component: 'QuantityPicker' },
    visibleTests: [
      {
        id: 'v1',
        description: 'shows the initial quantity',
        call: `render(<QuantityPicker initial={3} min={1} max={5} />);
return screen.getByTestId('quantity').textContent;`,
        expected: '"3"',
      },
      {
        id: 'v2',
        description: 'Increase raises the quantity by one per click',
        call: `render(<QuantityPicker initial={3} min={1} max={5} />);
const inc = screen.getByRole('button', { name: 'Increase' });
fireEvent.click(inc);
fireEvent.click(inc);
return screen.getByTestId('quantity').textContent;`,
        expected: '"5"',
      },
      {
        id: 'v3',
        description: 'Decrease is disabled at the minimum',
        call: `render(<QuantityPicker initial={1} min={1} max={5} />);
return screen.getByRole('button', { name: 'Decrease' }).disabled;`,
        expected: 'true',
      },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'never exceeds max and disables Increase there',
        call: `render(<QuantityPicker initial={4} min={1} max={5} />);
const inc = screen.getByRole('button', { name: 'Increase' });
fireEvent.click(inc);
fireEvent.click(inc);
fireEvent.click(inc);
return [screen.getByTestId('quantity').textContent, screen.getByRole('button', { name: 'Increase' }).disabled];`,
        expected: '["5",true]',
      },
      {
        id: 'h2',
        description: 'defaults to min = 0 when no props are given',
        call: `render(<QuantityPicker />);
return [screen.getByTestId('quantity').textContent, screen.getByRole('button', { name: 'Decrease' }).disabled];`,
        expected: '["0",true]',
      },
      {
        id: 'h3',
        description: 'clamps an out-of-range initial value',
        call: `render(<QuantityPicker initial={20} max={5} />);
return screen.getByTestId('quantity').textContent;`,
        expected: '"5"',
      },
      {
        id: 'h4',
        description: 'mixed clicks and re-enabling Decrease',
        call: `render(<QuantityPicker initial={2} min={2} max={6} />);
fireEvent.click(screen.getByRole('button', { name: 'Increase' }));
fireEvent.click(screen.getByRole('button', { name: 'Increase' }));
fireEvent.click(screen.getByRole('button', { name: 'Decrease' }));
return [screen.getByTestId('quantity').textContent, screen.getByRole('button', { name: 'Decrease' }).disabled];`,
        expected: '["3",false]',
      },
    ],
    hints: [
      'Keep a single number in state: `const [qty, setQty] = useState(...)`.',
      'Compute the starting value once with `Math.min(max, Math.max(min, initial ?? min))`.',
      'Set `disabled={qty <= min}` on Decrease and `disabled={qty >= max}` on Increase, and clamp inside the handlers too.',
    ],
    solution: {
      code: `import { useState } from 'react';

type QuantityPickerProps = { min?: number; max?: number; initial?: number };

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export default function QuantityPicker({ min = 0, max = 10, initial }: QuantityPickerProps) {
  const [qty, setQty] = useState(() => clamp(initial ?? min, min, max));

  return (
    <div>
      <button type="button" onClick={() => setQty((q) => clamp(q - 1, min, max))} disabled={qty <= min}>
        Decrease
      </button>
      <span data-testid="quantity">{qty}</span>
      <button type="button" onClick={() => setQty((q) => clamp(q + 1, min, max))} disabled={qty >= max}>
        Increase
      </button>
    </div>
  );
}
`,
      explanation:
        'The quantity is the only piece of state. The initial value is clamped once using a lazy initialiser. Each click uses a functional update so consecutive clicks always build on the latest value, and the result is clamped again. The disabled flags are derived from the current quantity on every render, so they can never get out of sync.',
      complexity: 'O(1) per click',
    },
    commonMistakes: [
      'Forgetting to clamp the initial prop',
      'Storing disabled flags in separate state that can drift out of sync',
      'Rendering extra text (like "Qty:") inside the quantity element',
      'Using `qty + 1` without clamping, relying only on the disabled attribute',
    ],
    estimatedMinutes: 10,
  },
  {
    id: 'react-effects-pausable-countdown',
    title: 'Pausable Countdown',
    language: 'react',
    topics: ['effects', 'timers', 'state'],
    difficulty: 'medium',
    statement: `Build a \`Countdown\` component that counts down from a number using an interval timer.

Props:

- \`from\` — the starting number (an integer \`>= 0\`)
- \`intervalMs\` — milliseconds between ticks, default \`1000\`

Behaviour:

- The countdown **starts running as soon as the component mounts**. Every \`intervalMs\` the remaining number goes down by 1.
- An element with \`data-testid="remaining"\` shows **only** the remaining number (e.g. \`7\`). When the number reaches \`0\` it shows the text \`Done\` instead.
- While the countdown is running there is a button labelled \`Pause\`. Clicking it stops the countdown and the button's label becomes \`Resume\`. Clicking \`Resume\` continues counting from where it stopped and the label goes back to \`Pause\`.
- When the countdown is \`Done\` (including when \`from\` is \`0\`), **no button is rendered** and the timer must stop.

Use \`useEffect\` to start the interval and return a cleanup function that clears it, so that pausing, finishing and unmounting all stop the timer.`,
    objectives: [
      'Start and stop side effects with useEffect',
      'Return cleanup functions that clear timers',
      'Use functional state updates inside interval callbacks',
    ],
    inputOutput: 'export default function Countdown(props: { from: number; intervalMs?: number }): JSX.Element',
    constraints: [
      'Only imports from "react" are available',
      '0 <= from <= 1000',
      'The remaining number must never go below 0',
    ],
    examples: [
      {
        input: '<Countdown from={3} intervalMs={1000} />',
        output: 'shows 3, then 2, 1 and finally "Done"',
      },
      {
        input: 'click Pause after one tick',
        output: 'the number stays at 2 and the button reads "Resume"',
      },
      {
        input: '<Countdown from={0} />',
        output: 'shows "Done" immediately with no button',
      },
    ],
    starterCode: `import { useEffect, useState } from 'react';

type CountdownProps = { from: number; intervalMs?: number };

export default function Countdown({ from, intervalMs = 1000 }: CountdownProps) {
  // TODO: count down with an interval started in useEffect
  return <div>Countdown goes here</div>;
}
`,
    evaluation: { kind: 'react', component: 'Countdown' },
    visibleTests: [
      {
        id: 'v1',
        description: 'shows the starting number with a Pause button',
        call: `render(<Countdown from={5} intervalMs={50} />);
return [screen.getByTestId('remaining').textContent, screen.queryByRole('button', { name: 'Pause' }) !== null];`,
        expected: '["5",true]',
      },
      {
        id: 'v2',
        description: 'reaches Done',
        call: `render(<Countdown from={2} intervalMs={20} />);
await waitFor(() => {
  if (screen.getByTestId('remaining').textContent !== 'Done') throw new Error('still counting');
});
return screen.getByTestId('remaining').textContent;`,
        expected: '"Done"',
      },
      {
        id: 'v3',
        description: 'Pause freezes the number',
        call: `render(<Countdown from={50} intervalMs={20} />);
await sleep(70);
fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
const before = screen.getByTestId('remaining').textContent;
await sleep(80);
const after = screen.getByTestId('remaining').textContent;
return [before === after, Number(before) < 50, Number(before) > 0];`,
        expected: '[true,true,true]',
      },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'Resume continues counting',
        call: `render(<Countdown from={50} intervalMs={20} />);
fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
const paused = screen.getByTestId('remaining').textContent;
fireEvent.click(screen.getByRole('button', { name: 'Resume' }));
await waitFor(() => {
  if (Number(screen.getByTestId('remaining').textContent) >= 50) throw new Error('not resumed');
});
return [paused, screen.queryByRole('button', { name: 'Pause' }) !== null];`,
        expected: '["50",true]',
      },
      {
        id: 'h2',
        description: 'from = 0 is immediately Done with no button',
        call: `const { container } = render(<Countdown from={0} intervalMs={20} />);
return [screen.getByTestId('remaining').textContent, container.querySelector('button') === null];`,
        expected: '["Done",true]',
      },
      {
        id: 'h3',
        description: 'stays Done (never negative) and removes the button',
        call: `const { container } = render(<Countdown from={2} intervalMs={10} />);
await sleep(120);
return [screen.getByTestId('remaining').textContent, container.querySelector('button') === null];`,
        expected: '["Done",true]',
      },
    ],
    hints: [
      'Keep two pieces of state: the remaining number and whether the countdown is running.',
      'Inside the effect, only call `setInterval` when running and not finished; return `() => clearInterval(id)`.',
      'Use `setRemaining((r) => r - 1)` so the interval callback never reads a stale value.',
      'List everything the effect reads (running, finished, intervalMs) in its dependency array.',
    ],
    solution: {
      code: `import { useEffect, useState } from 'react';

type CountdownProps = { from: number; intervalMs?: number };

export default function Countdown({ from, intervalMs = 1000 }: CountdownProps) {
  const [remaining, setRemaining] = useState(Math.max(0, from));
  const [running, setRunning] = useState(true);
  const done = remaining <= 0;

  useEffect(() => {
    if (!running || done) return;
    const id = setInterval(() => {
      setRemaining((r) => Math.max(0, r - 1));
    }, intervalMs);
    return () => clearInterval(id);
  }, [running, done, intervalMs]);

  return (
    <div>
      <p data-testid="remaining">{done ? 'Done' : remaining}</p>
      {!done && (
        <button type="button" onClick={() => setRunning((r) => !r)}>
          {running ? 'Pause' : 'Resume'}
        </button>
      )}
    </div>
  );
}
`,
      explanation:
        'The effect owns the interval. It only starts one while the countdown is running and not finished, and its cleanup clears it. Whenever `running` or `done` changes, React runs the cleanup (clearing the old interval) and re-runs the effect, so pausing, finishing and unmounting all stop the timer. The interval callback uses a functional update, so it never captures a stale `remaining` value.',
      complexity: 'O(1) work per tick',
    },
    commonMistakes: [
      'Forgetting to return a cleanup, which leaves intervals running after pause or unmount',
      'Reading `remaining` directly inside the interval callback (stale closure)',
      'Starting a new interval on every render by omitting the dependency array',
      'Letting the number go negative instead of stopping at Done',
    ],
    estimatedMinutes: 20,
  },
  {
    id: 'react-forms-validated-signup',
    title: 'Validated Sign-up Form',
    language: 'react',
    topics: ['controlled-forms', 'validation', 'events'],
    difficulty: 'medium',
    statement: `Build a \`SignupForm\` component with **controlled** inputs.

Props: \`onSubmit(values: { email: string; password: string })\` — called on a successful submit.

Render a \`<form>\` containing:

- an input labelled \`Email\` (use a \`<label>\` whose text is exactly \`Email\`)
- an input of \`type="password"\` labelled \`Password\`
- a submit button with the text \`Sign up\`

When the form is submitted (call \`event.preventDefault()\`), validate the current values:

- The email, after trimming surrounding spaces, must contain an \`@\` that is neither the first nor the last character. Otherwise render \`<p data-testid="email-error">Enter a valid email address</p>\`.
- The password must be at least 8 characters long. Otherwise render \`<p data-testid="password-error">Password must be at least 8 characters</p>\`.

If anything is invalid, show every applicable error and **do not** call \`onSubmit\`. Errors are only re-evaluated on submit (an error from a previous submit disappears once a later submit finds that field valid).

If everything is valid, call \`onSubmit({ email: trimmedEmail, password })\`, then clear both inputs and remove any errors.`,
    objectives: [
      'Keep form values in React state with value + onChange',
      'Handle form submission and prevent the browser default',
      'Render validation errors conditionally',
    ],
    inputOutput:
      'export default function SignupForm(props: { onSubmit: (values: { email: string; password: string }) => void }): JSX.Element',
    constraints: [
      'Only imports from "react" are available',
      'Inputs must be controlled (value comes from state)',
      'Error elements must not be rendered when their field is valid',
    ],
    examples: [
      {
        input: 'Email "ana@example.com", Password "hunter2hunter", submit',
        output: 'onSubmit({ email: "ana@example.com", password: "hunter2hunter" }) and both inputs become empty',
      },
      {
        input: 'Email "ana@example.com", Password "short", submit',
        output: 'shows "Password must be at least 8 characters"; onSubmit is not called',
      },
      {
        input: 'Email "@example.com", Password "longenough", submit',
        output: 'shows "Enter a valid email address"',
        explanation: 'The @ may not be the first character.',
      },
    ],
    starterCode: `import { useState } from 'react';

type Values = { email: string; password: string };

export default function SignupForm({ onSubmit }: { onSubmit: (values: Values) => void }) {
  // TODO: controlled Email and Password inputs, validation and submit
  return <div>SignupForm goes here</div>;
}
`,
    evaluation: { kind: 'react', component: 'SignupForm' },
    visibleTests: [
      {
        id: 'v1',
        description: 'typing updates the controlled inputs',
        call: `render(<SignupForm onSubmit={() => {}} />);
fireEvent.change(screen.getByLabelText('Email'), 'a@b.co');
fireEvent.change(screen.getByLabelText('Password'), 'secret123');
return [screen.getByLabelText('Email').value, screen.getByLabelText('Password').value, screen.getByLabelText('Password').type];`,
        expected: '["a@b.co","secret123","password"]',
      },
      {
        id: 'v2',
        description: 'valid submit calls onSubmit with the values',
        call: `let got = null;
const { container } = render(<SignupForm onSubmit={(v) => { got = v; }} />);
fireEvent.change(screen.getByLabelText('Email'), 'ana@example.com');
fireEvent.change(screen.getByLabelText('Password'), 'hunter2hunter');
fireEvent.submit(container.querySelector('form'));
return got;`,
        expected: '{"email":"ana@example.com","password":"hunter2hunter"}',
      },
      {
        id: 'v3',
        description: 'short password shows an error and blocks submit',
        call: `let got = null;
const { container } = render(<SignupForm onSubmit={(v) => { got = v; }} />);
fireEvent.change(screen.getByLabelText('Email'), 'ana@example.com');
fireEvent.change(screen.getByLabelText('Password'), 'short');
fireEvent.submit(container.querySelector('form'));
return [got, screen.getByTestId('password-error').textContent, screen.queryByTestId('email-error') === null];`,
        expected: '[null,"Password must be at least 8 characters",true]',
      },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'invalid email and password show both errors',
        call: `let calls = 0;
const { container } = render(<SignupForm onSubmit={() => { calls += 1; }} />);
fireEvent.change(screen.getByLabelText('Email'), 'ana.example.com');
fireEvent.change(screen.getByLabelText('Password'), '1234567');
fireEvent.submit(container.querySelector('form'));
return [calls, screen.getByTestId('email-error').textContent, screen.getByTestId('password-error').textContent];`,
        expected: '[0,"Enter a valid email address","Password must be at least 8 characters"]',
      },
      {
        id: 'h2',
        description: 'email is trimmed before submit',
        call: `let got = null;
const { container } = render(<SignupForm onSubmit={(v) => { got = v; }} />);
fireEvent.change(screen.getByLabelText('Email'), '  bo@site.io  ');
fireEvent.change(screen.getByLabelText('Password'), '12345678');
fireEvent.submit(container.querySelector('form'));
return got;`,
        expected: '{"email":"bo@site.io","password":"12345678"}',
      },
      {
        id: 'h3',
        description: 'inputs are cleared after a successful submit',
        call: `const { container } = render(<SignupForm onSubmit={() => {}} />);
fireEvent.change(screen.getByLabelText('Email'), 'cy@mail.dev');
fireEvent.change(screen.getByLabelText('Password'), 'correct horse');
fireEvent.submit(container.querySelector('form'));
return [screen.getByLabelText('Email').value, screen.getByLabelText('Password').value];`,
        expected: '["",""]',
      },
      {
        id: 'h4',
        description: 'errors disappear after fixing and resubmitting',
        call: `let got = null;
const { container } = render(<SignupForm onSubmit={(v) => { got = v; }} />);
fireEvent.change(screen.getByLabelText('Email'), 'dee@');
fireEvent.change(screen.getByLabelText('Password'), 'tiny');
fireEvent.submit(container.querySelector('form'));
const hadErrors = screen.queryByTestId('email-error') !== null && screen.queryByTestId('password-error') !== null;
fireEvent.change(screen.getByLabelText('Email'), 'dee@host.org');
fireEvent.change(screen.getByLabelText('Password'), 'not so tiny');
fireEvent.submit(container.querySelector('form'));
return [hadErrors, screen.queryByTestId('email-error') === null, screen.queryByTestId('password-error') === null, got];`,
        expected: '[true,true,true,{"email":"dee@host.org","password":"not so tiny"}]',
      },
    ],
    hints: [
      'Keep `email`, `password` and an `errors` object in state; bind each input with `value` and `onChange`.',
      'Associate labels with inputs using `htmlFor` + `id`, or by wrapping the input inside the `<label>`.',
      'In the submit handler, call `event.preventDefault()`, build the errors object from the current values, and only call `onSubmit` when it is empty.',
      'An `@` that is not the first or last character means `indexOf("@") > 0` and `lastIndexOf("@") < length - 1`.',
    ],
    solution: {
      code: `import { useState } from 'react';

type Values = { email: string; password: string };
type Errors = { email?: string; password?: string };

function validate(email: string, password: string): Errors {
  const errors: Errors = {};
  const at = email.indexOf('@');
  if (at <= 0 || email.lastIndexOf('@') >= email.length - 1) {
    errors.email = 'Enter a valid email address';
  }
  if (password.length < 8) {
    errors.password = 'Password must be at least 8 characters';
  }
  return errors;
}

export default function SignupForm({ onSubmit }: { onSubmit: (values: Values) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Errors>({});

  function handleSubmit(event: { preventDefault(): void }) {
    event.preventDefault();
    const trimmed = email.trim();
    const next = validate(trimmed, password);
    setErrors(next);
    if (next.email || next.password) return;
    onSubmit({ email: trimmed, password });
    setEmail('');
    setPassword('');
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <label htmlFor="signup-email">Email</label>
      <input id="signup-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      {errors.email && <p data-testid="email-error">{errors.email}</p>}

      <label htmlFor="signup-password">Password</label>
      <input id="signup-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
      {errors.password && <p data-testid="password-error">{errors.password}</p>}

      <button type="submit">Sign up</button>
    </form>
  );
}
`,
      explanation:
        'Both inputs read their value from state and write it back in `onChange`, which makes them controlled. The submit handler prevents the page reload, validates a trimmed copy of the email, and stores the resulting error messages in state so they render below the matching field. Only when there are no errors does it call `onSubmit`, then it resets the fields. Because the errors object is replaced on every submit, fixed fields lose their error automatically.',
      complexity: 'O(n) per submit in the length of the inputs',
    },
    commonMistakes: [
      'Forgetting `event.preventDefault()`, which reloads the page',
      'Passing the untrimmed email to onSubmit',
      'Calling onSubmit before checking for errors',
      'Using `defaultValue`, which makes the inputs uncontrolled so they cannot be cleared',
      'Labels whose text is not exactly "Email" / "Password", so they cannot be found',
    ],
    estimatedMinutes: 20,
  },
  {
    id: 'react-lists-shopping-list-keys',
    title: 'Shopping List with Stable Keys',
    language: 'react',
    topics: ['lists-keys', 'state', 'arrays'],
    difficulty: 'easy',
    statement: `Build a \`ShoppingList\` component.

Props: \`initialItems?: string[]\` (default \`[]\`).

Render:

- a text input labelled \`Item\` (a \`<label>\` with exactly that text) and a button named \`Add\`. Clicking \`Add\` trims the input; if the result is not empty it is appended to the end of the list and the input is cleared. Blank input is ignored. Duplicate names are allowed.
- a \`<ul>\` with one \`<li>\` per item. Each \`<li>\` contains:
  - \`<span data-testid="item-name">\` with the item's name
  - a checkbox with \`aria-label\` \`Got <name>\` (e.g. \`Got Milk\`), unchecked when the item is added
  - a button with \`aria-label\` \`Remove <name>\` (e.g. \`Remove Milk\`) that removes **only that row**
- when the list is empty, \`<p data-testid="empty">Your list is empty</p>\` instead of any list items.

A row's checkbox state must stay attached to its item when other rows are removed. Give every item a **stable unique id** when it is created and use that id as the \`key\` — not the array index and not the name.`,
    objectives: [
      'Render arrays with map and give each element a stable key',
      'Update arrays immutably when adding and removing',
      'Understand why index keys break per-row state',
    ],
    inputOutput: 'export default function ShoppingList(props: { initialItems?: string[] }): JSX.Element',
    constraints: [
      'Only imports from "react" are available',
      'Do not mutate state arrays in place',
      'Up to 100 items',
    ],
    examples: [
      {
        input: '<ShoppingList initialItems={["Milk", "Eggs"]} />, type "Bread", click Add',
        output: 'item names: Milk, Eggs, Bread',
      },
      {
        input: 'tick "Got Eggs", then click "Remove Milk"',
        output: 'Eggs is still ticked',
        explanation: 'With index keys the tick would jump to the wrong row.',
      },
      {
        input: '<ShoppingList />',
        output: 'shows "Your list is empty"',
      },
    ],
    starterCode: `import { useState } from 'react';

export default function ShoppingList({ initialItems = [] }: { initialItems?: string[] }) {
  // TODO: render the input, the Add button and the list
  return <div>ShoppingList goes here</div>;
}
`,
    evaluation: { kind: 'react', component: 'ShoppingList' },
    visibleTests: [
      {
        id: 'v1',
        description: 'renders the initial items in order',
        call: `const { container } = render(<ShoppingList initialItems={['Milk', 'Eggs']} />);
return [...container.querySelectorAll('[data-testid="item-name"]')].map((el) => el.textContent);`,
        expected: '["Milk","Eggs"]',
      },
      {
        id: 'v2',
        description: 'Add appends a new item',
        call: `const { container } = render(<ShoppingList initialItems={['Milk', 'Eggs']} />);
fireEvent.change(screen.getByLabelText('Item'), 'Bread');
fireEvent.click(screen.getByRole('button', { name: 'Add' }));
return [...container.querySelectorAll('[data-testid="item-name"]')].map((el) => el.textContent);`,
        expected: '["Milk","Eggs","Bread"]',
      },
      {
        id: 'v3',
        description: 'Remove deletes the row',
        call: `const { container } = render(<ShoppingList initialItems={['Milk', 'Eggs']} />);
fireEvent.click(screen.getByRole('button', { name: 'Remove Milk' }));
return [...container.querySelectorAll('[data-testid="item-name"]')].map((el) => el.textContent);`,
        expected: '["Eggs"]',
      },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'blank input is ignored',
        call: `const { container } = render(<ShoppingList initialItems={['Milk']} />);
fireEvent.change(screen.getByLabelText('Item'), '   ');
fireEvent.click(screen.getByRole('button', { name: 'Add' }));
return container.querySelectorAll('li').length;`,
        expected: '1',
      },
      {
        id: 'h2',
        description: 'trims, clears the input and hides the empty message',
        call: `const { container } = render(<ShoppingList />);
const hadEmpty = screen.queryByTestId('empty') !== null;
fireEvent.change(screen.getByLabelText('Item'), '  Tea  ');
fireEvent.click(screen.getByRole('button', { name: 'Add' }));
return [hadEmpty, [...container.querySelectorAll('[data-testid="item-name"]')].map((el) => el.textContent), screen.getByLabelText('Item').value, screen.queryByTestId('empty') === null];`,
        expected: '[true,["Tea"],"",true]',
      },
      {
        id: 'h3',
        description: 'removing the last item shows the empty message',
        call: `const { container } = render(<ShoppingList initialItems={['Milk']} />);
fireEvent.click(screen.getByRole('button', { name: 'Remove Milk' }));
return [screen.getByTestId('empty').textContent, container.querySelectorAll('li').length];`,
        expected: '["Your list is empty",0]',
      },
      {
        id: 'h4',
        description: 'checkbox state stays with its item after a removal',
        call: `render(<ShoppingList initialItems={['Milk', 'Eggs', 'Jam']} />);
fireEvent.click(screen.getByRole('checkbox', { name: 'Got Eggs' }));
fireEvent.click(screen.getByRole('button', { name: 'Remove Milk' }));
return [screen.getByRole('checkbox', { name: 'Got Eggs' }).checked, screen.getByRole('checkbox', { name: 'Got Jam' }).checked];`,
        expected: '[true,false]',
      },
      {
        id: 'h5',
        description: 'removing one of two duplicates removes only that row',
        call: `const { container } = render(<ShoppingList initialItems={['Milk', 'Eggs']} />);
fireEvent.change(screen.getByLabelText('Item'), 'Milk');
fireEvent.click(screen.getByRole('button', { name: 'Add' }));
fireEvent.click(screen.getAllByRole('button', { name: 'Remove Milk' })[0]);
return [...container.querySelectorAll('[data-testid="item-name"]')].map((el) => el.textContent);`,
        expected: '["Eggs","Milk"]',
      },
    ],
    hints: [
      'Store items as objects such as `{ id, name, got }` rather than plain strings.',
      'Generate ids with a counter kept in `useRef`, starting after the initial items.',
      'Remove with `items.filter((item) => item.id !== id)`; filtering by name removes duplicates too.',
      'Use `key={item.id}` so React keeps each row\'s DOM and state attached to the right item.',
    ],
    solution: {
      code: `import { useRef, useState } from 'react';

type Item = { id: number; name: string; got: boolean };

export default function ShoppingList({ initialItems = [] }: { initialItems?: string[] }) {
  const [items, setItems] = useState<Item[]>(() =>
    initialItems.map((name, index) => ({ id: index, name, got: false })),
  );
  const nextId = useRef(initialItems.length);
  const [draft, setDraft] = useState('');

  function add() {
    const name = draft.trim();
    if (!name) return;
    const id = nextId.current++;
    setItems((prev) => [...prev, { id, name, got: false }]);
    setDraft('');
  }

  function remove(id: number) {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }

  function toggle(id: number) {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, got: !item.got } : item)));
  }

  return (
    <div>
      <label htmlFor="shopping-item">Item</label>
      <input id="shopping-item" type="text" value={draft} onChange={(e) => setDraft(e.target.value)} />
      <button type="button" onClick={add}>
        Add
      </button>
      {items.length === 0 ? (
        <p data-testid="empty">Your list is empty</p>
      ) : (
        <ul>
          {items.map((item) => (
            <li key={item.id}>
              <input
                type="checkbox"
                aria-label={'Got ' + item.name}
                checked={item.got}
                onChange={() => toggle(item.id)}
              />
              <span data-testid="item-name">{item.name}</span>
              <button type="button" aria-label={'Remove ' + item.name} onClick={() => remove(item.id)}>
                x
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
`,
      explanation:
        'Each item becomes an object with an id that never changes, assigned from a counter in a ref. Rendering uses that id as the key, so React matches rows to items rather than to positions. Removing filters by id, which handles duplicate names, and the checkbox state lives on the item itself so it moves with the item. Adding trims the draft and ignores blank input.',
      complexity: 'O(n) per add, remove or toggle',
    },
    commonMistakes: [
      'Using the array index as the key, so ticks jump to the wrong row after a removal',
      'Using the name as the key, which collides for duplicates',
      'Removing by name, which deletes every duplicate',
      'Mutating the array with push/splice instead of creating a new one',
      'Forgetting to clear or trim the input',
    ],
    estimatedMinutes: 15,
  },
  {
    id: 'react-custom-hooks-undoable-name',
    title: 'Undo and Redo Hook',
    language: 'react',
    topics: ['custom-hooks', 'state', 'immutability'],
    difficulty: 'medium',
    statement: `Write a reusable custom hook \`useUndoable(initial)\` and use it in a small \`NameEditor\` component.

\`useUndoable<T>(initial: T)\` returns an object:

- \`value\` — the current value
- \`set(next)\` — makes \`next\` the current value; the previous value becomes undoable and any redo history is discarded
- \`undo()\` — goes back one step (does nothing if there is nothing to undo)
- \`redo()\` — re-applies the most recently undone value (does nothing if there is nothing to redo)
- \`canUndo\`, \`canRedo\` — booleans

Define the hook as a named function in the same file (\`export function useUndoable...\`).

\`NameEditor\` (the default export) takes \`initialName?: string\` (default \`''\`) and renders:

- a text input labelled \`Name\` whose value is the hook's \`value\`; every change event calls \`set\` with the new text (so each change is one undo step)
- \`<p data-testid="greeting">\` with the text \`Hello, <name>!\`, or \`Hello, stranger!\` when the name is empty or only spaces
- a button \`Undo\`, disabled when \`canUndo\` is false
- a button \`Redo\`, disabled when \`canRedo\` is false`,
    objectives: [
      'Extract stateful logic into a custom hook',
      'Model history as past / present / future stacks',
      'Update nested state immutably with functional updates',
    ],
    inputOutput:
      'export function useUndoable<T>(initial: T): { value: T; set(next: T): void; undo(): void; redo(): void; canUndo: boolean; canRedo: boolean }\nexport default function NameEditor(props: { initialName?: string }): JSX.Element',
    constraints: [
      'Only imports from "react" are available',
      'The hook must not depend on NameEditor; it should work for any value type',
      'Do not mutate history arrays in place',
    ],
    examples: [
      {
        input: '<NameEditor initialName="Ana" />, type "Bo", type "Cy", click Undo',
        output: 'greeting "Hello, Bo!" and the input shows "Bo"',
      },
      {
        input: 'type "Bo", click Undo, click Redo',
        output: 'greeting "Hello, Bo!" and Redo is disabled',
      },
      {
        input: '<NameEditor />',
        output: 'greeting "Hello, stranger!" and Undo is disabled',
      },
    ],
    starterCode: `import { useState } from 'react';

export function useUndoable<T>(initial: T) {
  // TODO: track past, present and future values
  return { value: initial, set: (next: T) => {}, undo: () => {}, redo: () => {}, canUndo: false, canRedo: false };
}

export default function NameEditor({ initialName = '' }: { initialName?: string }) {
  // TODO: use the hook to power the input, greeting and buttons
  return <div>NameEditor goes here</div>;
}
`,
    evaluation: { kind: 'react', component: 'NameEditor' },
    visibleTests: [
      {
        id: 'v1',
        description: 'greets the initial name',
        call: `render(<NameEditor initialName="Ana" />);
return [screen.getByTestId('greeting').textContent, screen.getByLabelText('Name').value];`,
        expected: '["Hello, Ana!","Ana"]',
      },
      {
        id: 'v2',
        description: 'typing updates the greeting',
        call: `render(<NameEditor initialName="Ana" />);
fireEvent.change(screen.getByLabelText('Name'), 'Bo');
return screen.getByTestId('greeting').textContent;`,
        expected: '"Hello, Bo!"',
      },
      {
        id: 'v3',
        description: 'Undo restores the previous value',
        call: `render(<NameEditor initialName="Ana" />);
fireEvent.change(screen.getByLabelText('Name'), 'Bo');
fireEvent.change(screen.getByLabelText('Name'), 'Cy');
fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
return [screen.getByTestId('greeting').textContent, screen.getByLabelText('Name').value];`,
        expected: '["Hello, Bo!","Bo"]',
      },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'empty name greets a stranger and nothing is undoable',
        call: `render(<NameEditor />);
return [screen.getByTestId('greeting').textContent, screen.getByRole('button', { name: 'Undo' }).disabled, screen.getByRole('button', { name: 'Redo' }).disabled];`,
        expected: '["Hello, stranger!",true,true]',
      },
      {
        id: 'h2',
        description: 'Redo re-applies an undone value and then disables',
        call: `render(<NameEditor initialName="Ana" />);
fireEvent.change(screen.getByLabelText('Name'), 'Bo');
fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
const afterUndo = screen.getByTestId('greeting').textContent;
fireEvent.click(screen.getByRole('button', { name: 'Redo' }));
return [afterUndo, screen.getByTestId('greeting').textContent, screen.getByRole('button', { name: 'Redo' }).disabled];`,
        expected: '["Hello, Ana!","Hello, Bo!",true]',
      },
      {
        id: 'h3',
        description: 'a new edit after undo clears the redo history',
        call: `render(<NameEditor initialName="Ana" />);
const input = screen.getByLabelText('Name');
fireEvent.change(input, 'Bo');
fireEvent.change(input, 'Cy');
fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
fireEvent.change(input, 'Dee');
const redoDisabled = screen.getByRole('button', { name: 'Redo' }).disabled;
fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
return [redoDisabled, screen.getByTestId('greeting').textContent, screen.getByRole('button', { name: 'Undo' }).disabled];`,
        expected: '[true,"Hello, Ana!",true]',
      },
      {
        id: 'h4',
        description: 'whitespace-only name greets a stranger but stays undoable',
        call: `render(<NameEditor initialName="Ana" />);
fireEvent.change(screen.getByLabelText('Name'), '   ');
return [screen.getByTestId('greeting').textContent, screen.getByRole('button', { name: 'Undo' }).disabled];`,
        expected: '["Hello, stranger!",false]',
      },
    ],
    hints: [
      'Keep one state object `{ past, present, future }` so all three always change together.',
      '`set` pushes `present` onto `past`, replaces `present`, and empties `future`.',
      '`undo` moves the last item of `past` into `present` and puts the old `present` at the front of `future`; `redo` is the mirror image.',
      'Use functional updates (`setState((s) => ...)`) so rapid calls never read stale history.',
    ],
    solution: {
      code: `import { useState } from 'react';

type History<T> = { past: T[]; present: T; future: T[] };

export function useUndoable<T>(initial: T) {
  const [history, setHistory] = useState<History<T>>({ past: [], present: initial, future: [] });

  const set = (next: T) =>
    setHistory((h) => ({ past: [...h.past, h.present], present: next, future: [] }));

  const undo = () =>
    setHistory((h) =>
      h.past.length === 0
        ? h
        : { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future] },
    );

  const redo = () =>
    setHistory((h) =>
      h.future.length === 0
        ? h
        : { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) },
    );

  return {
    value: history.present,
    set,
    undo,
    redo,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
  };
}

export default function NameEditor({ initialName = '' }: { initialName?: string }) {
  const name = useUndoable(initialName);
  const shown = name.value.trim() === '' ? 'stranger' : name.value;

  return (
    <div>
      <label htmlFor="name-editor-input">Name</label>
      <input id="name-editor-input" type="text" value={name.value} onChange={(e) => name.set(e.target.value)} />
      <p data-testid="greeting">Hello, {shown}!</p>
      <button type="button" onClick={name.undo} disabled={!name.canUndo}>
        Undo
      </button>
      <button type="button" onClick={name.redo} disabled={!name.canRedo}>
        Redo
      </button>
    </div>
  );
}
`,
      explanation:
        'The hook stores the whole history in one state object: values before the current one (`past`), the current value (`present`) and undone values (`future`). Each operation returns a new object built with spreads and slices, so nothing is mutated. A new `set` empties `future`, which is what makes redo history disappear after a fresh edit. The component knows nothing about stacks; it just reads `value`, calls the actions and uses the booleans to disable buttons.',
      complexity: 'O(h) per operation where h is the history length (array copies), O(h) space',
    },
    commonMistakes: [
      'Keeping past, present and future in three separate useState calls that can get out of sync',
      'Forgetting to clear the redo stack on a new edit',
      'Mutating the history arrays with push/pop',
      'Calling the hook conditionally or inside an event handler',
      'Putting the stranger fallback into the stored value instead of only the greeting',
    ],
    estimatedMinutes: 25,
  },
  {
    id: 'react-context-theme-switcher',
    title: 'Theme Switcher with Context',
    language: 'react',
    topics: ['context', 'state', 'composition'],
    difficulty: 'medium',
    statement: `Share a light/dark theme between several components with React context instead of passing props down.

In one file, create:

- \`ThemeContext\` with \`createContext\`
- \`ThemeProvider({ initialTheme, children })\` that holds the theme (\`'light'\` or \`'dark'\`) in state and provides \`{ theme, toggleTheme }\`
- consumer components that read the context with \`useContext\`:
  - \`ThemeToggle\` — a button whose text is \`Switch to dark\` when the theme is light and \`Switch to light\` when it is dark; clicking it toggles the theme
  - \`Panel\` — \`<section data-testid="panel" data-theme={theme}>\` whose text is exactly \`Current theme: <theme>\` (e.g. \`Current theme: light\`)
  - \`StatusBar\` — \`<footer data-testid="status">\` whose text is \`Light mode on\` or \`Dark mode on\`
- \`ThemeDemo({ initialTheme = 'light' })\` (the default export) that renders the provider with a header (\`<h1>Dashboard</h1>\` and the \`ThemeToggle\`), the \`Panel\` and the \`StatusBar\`.

\`ThemeDemo\` must not pass \`theme\` as a prop to its children — they must get it from context.`,
    objectives: [
      'Create a context and provide a value with a Provider',
      'Consume context with useContext in nested components',
      'Expose both state and an updater function through context',
    ],
    inputOutput: "export default function ThemeDemo(props: { initialTheme?: 'light' | 'dark' }): JSX.Element",
    constraints: [
      'Only imports from "react" are available',
      'Exactly one toggle button is rendered',
      'The panel text must contain nothing except "Current theme: <theme>"',
    ],
    examples: [
      {
        input: '<ThemeDemo />',
        output: 'panel "Current theme: light", status "Light mode on", button "Switch to dark"',
      },
      {
        input: 'click "Switch to dark"',
        output: 'panel "Current theme: dark", status "Dark mode on", button "Switch to light"',
      },
      {
        input: '<ThemeDemo initialTheme="dark" />',
        output: 'panel has data-theme="dark"',
      },
    ],
    starterCode: `import { createContext, useContext, useState } from 'react';

// TODO: create ThemeContext, ThemeProvider, ThemeToggle, Panel and StatusBar

export default function ThemeDemo({ initialTheme = 'light' }: { initialTheme?: 'light' | 'dark' }) {
  return <div>ThemeDemo goes here</div>;
}
`,
    evaluation: { kind: 'react', component: 'ThemeDemo' },
    visibleTests: [
      {
        id: 'v1',
        description: 'defaults to the light theme',
        call: `render(<ThemeDemo />);
return [screen.getByTestId('panel').textContent, screen.getByTestId('status').textContent];`,
        expected: '["Current theme: light","Light mode on"]',
      },
      {
        id: 'v2',
        description: 'toggling switches every consumer to dark',
        call: `render(<ThemeDemo />);
fireEvent.click(screen.getByRole('button', { name: 'Switch to dark' }));
return [screen.getByTestId('panel').textContent, screen.getByTestId('status').textContent];`,
        expected: '["Current theme: dark","Dark mode on"]',
      },
      {
        id: 'v3',
        description: 'the toggle label follows the theme',
        call: `render(<ThemeDemo />);
fireEvent.click(screen.getByRole('button', { name: 'Switch to dark' }));
return [screen.queryByRole('button', { name: 'Switch to light' }) !== null, screen.queryByRole('button', { name: 'Switch to dark' }) === null];`,
        expected: '[true,true]',
      },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'respects initialTheme="dark"',
        call: `render(<ThemeDemo initialTheme="dark" />);
return [screen.getByTestId('panel').getAttribute('data-theme'), screen.getByTestId('status').textContent, screen.queryByRole('button', { name: 'Switch to light' }) !== null];`,
        expected: '["dark","Dark mode on",true]',
      },
      {
        id: 'h2',
        description: 'toggling twice returns to light',
        call: `render(<ThemeDemo />);
fireEvent.click(screen.getByRole('button', { name: 'Switch to dark' }));
fireEvent.click(screen.getByRole('button', { name: 'Switch to light' }));
return [screen.getByTestId('panel').getAttribute('data-theme'), screen.getByTestId('panel').textContent, screen.getByTestId('status').textContent];`,
        expected: '["light","Current theme: light","Light mode on"]',
      },
      {
        id: 'h3',
        description: 'renders the heading and a single toggle button',
        call: `const { container } = render(<ThemeDemo initialTheme="dark" />);
fireEvent.click(screen.getByRole('button', { name: 'Switch to light' }));
return [screen.getByRole('heading', { name: 'Dashboard' }).tagName, container.querySelectorAll('button').length, screen.getByTestId('panel').getAttribute('data-theme')];`,
        expected: '["H1",1,"light"]',
      },
    ],
    hints: [
      'Create the context at module level: `const ThemeContext = createContext(...)` with a sensible default value.',
      'The provider keeps `theme` in `useState(initialTheme)` and passes `{ theme, toggleTheme }` as the `value`.',
      'Each consumer calls `useContext(ThemeContext)` and reads only what it needs.',
      'A small `useTheme()` helper around `useContext` keeps consumers tidy.',
    ],
    solution: {
      code: `import { createContext, useContext, useState } from 'react';

type Theme = 'light' | 'dark';
type ThemeValue = { theme: Theme; toggleTheme: () => void };

const ThemeContext = createContext<ThemeValue>({ theme: 'light', toggleTheme: () => {} });

function useTheme() {
  return useContext(ThemeContext);
}

function ThemeProvider({ initialTheme, children }: { initialTheme: Theme; children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const toggleTheme = () => setTheme((t) => (t === 'light' ? 'dark' : 'light'));
  return <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>;
}

function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button type="button" onClick={toggleTheme}>
      {theme === 'light' ? 'Switch to dark' : 'Switch to light'}
    </button>
  );
}

function Panel() {
  const { theme } = useTheme();
  return (
    <section data-testid="panel" data-theme={theme}>
      Current theme: {theme}
    </section>
  );
}

function StatusBar() {
  const { theme } = useTheme();
  return <footer data-testid="status">{theme === 'light' ? 'Light mode on' : 'Dark mode on'}</footer>;
}

export default function ThemeDemo({ initialTheme = 'light' }: { initialTheme?: Theme }) {
  return (
    <ThemeProvider initialTheme={initialTheme}>
      <header>
        <h1>Dashboard</h1>
        <ThemeToggle />
      </header>
      <Panel />
      <StatusBar />
    </ThemeProvider>
  );
}
`,
      explanation:
        'The provider owns the theme state and publishes both the value and a toggle function through context. Every consumer reads the context directly, so the demo component never threads `theme` through props. When the toggle calls `toggleTheme`, the provider re-renders with a new value and React re-renders every component that reads the context.',
      complexity: 'O(1) per toggle (plus re-rendering the consumers)',
    },
    commonMistakes: [
      'Rendering consumers outside the Provider, so they only ever see the default value',
      'Providing only the theme string and no way to change it',
      'Passing theme as a prop alongside context, defeating the purpose',
      'Adding extra text inside the panel so its text no longer matches exactly',
    ],
    estimatedMinutes: 20,
  },
  {
    id: 'react-async-user-list-retry',
    title: 'Resilient User Loader',
    language: 'react',
    topics: ['async-ui', 'effects', 'race-conditions', 'error-handling'],
    difficulty: 'hard',
    statement: `Build a \`UserList\` component that loads data asynchronously and handles every state of the request.

Props: \`load: () => Promise<string[]>\` — returns a promise of user names. Call it when the component mounts.

Render exactly one of these states at a time:

- **Loading**: \`<p data-testid="loading">Loading...</p>\` (three ASCII dots)
- **Success with users**: a \`<ul>\` with one \`<li>\` per name, in order, each containing only the name
- **Success with no users**: \`<p data-testid="empty">No users found</p>\`
- **Error** (the promise rejects with an \`Error\`): \`<p role="alert">Error: <message></p>\` (the alert contains only that text) and, outside the alert, a button \`Retry\`

Clicking \`Retry\` calls \`load\` again and shows the loading state until the new request settles.

Race conditions matter:

- If the \`load\` prop changes, start a new request with the new function.
- A response from an **outdated** request (one started before a newer request, or before the component unmounted) must be ignored — it must never overwrite newer data.`,
    objectives: [
      'Model loading, success, empty and error states explicitly',
      'Run async work in an effect and re-run it when inputs change',
      'Ignore stale responses with an effect cleanup flag',
      'Trigger a refetch from an event handler',
    ],
    inputOutput: 'export default function UserList(props: { load: () => Promise<string[]> }): JSX.Element',
    constraints: [
      'Only imports from "react" are available',
      '`load` always returns a promise',
      'Never render the loading text together with results or errors',
    ],
    examples: [
      {
        input: "<UserList load={() => Promise.resolve(['Ana', 'Bo'])} />",
        output: '"Loading..." first, then a list with Ana and Bo',
      },
      {
        input: "<UserList load={() => Promise.reject(new Error('Network down'))} />",
        output: 'alert "Error: Network down" and a Retry button',
      },
      {
        input: 'load resolves slowly, then the load prop changes to a fast loader',
        output: "only the fast loader's names are shown, even after the slow one resolves",
        explanation: 'The slow response is outdated and must be ignored.',
      },
    ],
    starterCode: `import { useEffect, useState } from 'react';

export default function UserList({ load }: { load: () => Promise<string[]> }) {
  // TODO: call load in an effect and render loading / list / empty / error states
  return <div>UserList goes here</div>;
}
`,
    evaluation: { kind: 'react', component: 'UserList' },
    visibleTests: [
      {
        id: 'v1',
        description: 'shows the loading state while the request is pending',
        call: `const { container } = render(<UserList load={() => new Promise(() => {})} />);
return [screen.getByTestId('loading').textContent, container.querySelectorAll('li').length];`,
        expected: '["Loading...",0]',
      },
      {
        id: 'v2',
        description: 'renders the names once loaded',
        call: `const { container } = render(<UserList load={() => Promise.resolve(['Ana', 'Bo'])} />);
await waitFor(() => {
  if (container.querySelectorAll('li').length !== 2) throw new Error('waiting');
});
return [[...container.querySelectorAll('li')].map((li) => li.textContent), screen.queryByTestId('loading') === null];`,
        expected: '[["Ana","Bo"],true]',
      },
      {
        id: 'v3',
        description: 'shows an alert when loading fails',
        call: `render(<UserList load={() => Promise.reject(new Error('Network down'))} />);
await waitFor(() => screen.getByRole('alert'));
return [screen.getByRole('alert').textContent, screen.queryByRole('button', { name: 'Retry' }) !== null, screen.queryByTestId('loading') === null];`,
        expected: '["Error: Network down",true,true]',
      },
    ],
    hiddenTests: [
      {
        id: 'h1',
        description: 'an empty result shows the empty message',
        call: `const { container } = render(<UserList load={() => Promise.resolve([])} />);
await waitFor(() => screen.getByTestId('empty'));
return [screen.getByTestId('empty').textContent, container.querySelectorAll('li').length, screen.queryByTestId('loading') === null];`,
        expected: '["No users found",0,true]',
      },
      {
        id: 'h2',
        description: 'Retry loads again and replaces the error with results',
        call: `let fail = true;
const load = () => (fail ? Promise.reject(new Error('Oops')) : Promise.resolve(['Cy']));
const { container } = render(<UserList load={load} />);
await waitFor(() => screen.getByRole('alert'));
fail = false;
fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
await waitFor(() => {
  if (container.querySelectorAll('li').length !== 1) throw new Error('waiting');
});
return [[...container.querySelectorAll('li')].map((li) => li.textContent), screen.queryByRole('alert') === null, screen.queryByRole('button', { name: 'Retry' }) === null];`,
        expected: '[["Cy"],true,true]',
      },
      {
        id: 'h3',
        description: 'Retry shows the loading state again',
        call: `let fail = true;
const load = () => (fail ? Promise.reject(new Error('Oops')) : new Promise(() => {}));
render(<UserList load={load} />);
await waitFor(() => screen.getByRole('alert'));
fail = false;
fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
return [screen.queryByTestId('loading') !== null, screen.queryByRole('alert') === null];`,
        expected: '[true,true]',
      },
      {
        id: 'h4',
        description: 'a stale slow response does not overwrite a newer one',
        call: `const slow = () => new Promise((resolve) => setTimeout(() => resolve(['Old']), 40));
const fast = () => Promise.resolve(['New']);
function Harness() {
  const [useFast, setUseFast] = React.useState(false);
  return (
    <div>
      <button onClick={() => setUseFast(true)}>Swap</button>
      <UserList load={useFast ? fast : slow} />
    </div>
  );
}
const { container } = render(<Harness />);
fireEvent.click(screen.getByRole('button', { name: 'Swap' }));
await sleep(100);
return [...container.querySelectorAll('li')].map((li) => li.textContent);`,
        expected: '["New"]',
      },
    ],
    hints: [
      'Use one state value that describes the request, e.g. `{ status: "loading" } | { status: "success", users } | { status: "error", message }`.',
      'Call `load()` inside `useEffect` and list `load` in the dependency array.',
      'Declare `let ignore = false` inside the effect, set it to `true` in the cleanup, and skip `setState` when it is true.',
      'For Retry, keep an `attempt` counter in state, include it in the effect dependencies, and increment it on click.',
    ],
    solution: {
      code: `import { useEffect, useState } from 'react';

type RequestState =
  | { status: 'loading' }
  | { status: 'success'; users: string[] }
  | { status: 'error'; message: string };

export default function UserList({ load }: { load: () => Promise<string[]> }) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<RequestState>({ status: 'loading' });

  useEffect(() => {
    let ignore = false;
    setState({ status: 'loading' });
    load().then(
      (users) => {
        if (!ignore) setState({ status: 'success', users });
      },
      (error: unknown) => {
        if (!ignore) {
          setState({ status: 'error', message: error instanceof Error ? error.message : String(error) });
        }
      },
    );
    return () => {
      ignore = true;
    };
  }, [load, attempt]);

  if (state.status === 'loading') {
    return <p data-testid="loading">Loading...</p>;
  }

  if (state.status === 'error') {
    return (
      <div>
        <p role="alert">Error: {state.message}</p>
        <button type="button" onClick={() => setAttempt((n) => n + 1)}>
          Retry
        </button>
      </div>
    );
  }

  if (state.users.length === 0) {
    return <p data-testid="empty">No users found</p>;
  }

  return (
    <ul>
      {state.users.map((name, index) => (
        <li key={index + ':' + name}>{name}</li>
      ))}
    </ul>
  );
}
`,
      explanation:
        'A single discriminated-union state makes it impossible to show loading and results at once. The effect starts a request whenever `load` or the retry counter changes and resets the UI to loading. Its cleanup flips a local `ignore` flag, so when a newer request starts (or the component unmounts) the older promise can still settle but its result is discarded. Retry simply bumps the counter, which re-runs the effect.',
      complexity: 'O(n) render for n users; one request per mount, load change or retry',
    },
    commonMistakes: [
      'Omitting `load` from the dependency array, so a new loader is never used',
      'Not ignoring outdated responses, so a slow old request overwrites newer data',
      'Using separate isLoading / error / data states that can all be set at once',
      'Forgetting to reset to the loading state on retry',
      'Putting the Retry button inside the alert so the alert text no longer matches',
    ],
    estimatedMinutes: 35,
  },
]);

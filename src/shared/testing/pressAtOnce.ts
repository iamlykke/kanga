import { act, screen } from '@testing-library/react-native';

/** Taps keypad keys and buttons by label with no render in between, unlike `fireEvent`. */
export async function pressAtOnce(...labels: string[]): Promise<void> {
  const targets = labels.map((name) => screen.getByLabelText(name));
  await act(async () => {
    for (const target of targets) (target.props.onClick as (event: object) => void)({});
  });
}

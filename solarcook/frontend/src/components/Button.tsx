import React from 'react';
import { NavLink, NavLinkProps } from 'react-router-dom';

export type ButtonVariant =
  | 'primary'
  | 'ink'
  | 'secondary'
  | 'quiet'
  | 'link'
  | 'icon'
  | 'danger'
  | 'seg'
  | 'tab'
  | 'tile'
  | 'step';

export type ButtonSize = 'sm' | 'md';
export type ButtonSurface = 'light' | 'dark';
export type ButtonFeedbackState = 'error' | 'success';

interface SharedButtonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  surface?: ButtonSurface;
  fullWidth?: boolean;
  selected?: boolean;
  complete?: boolean;
  loading?: boolean;
  feedbackState?: ButtonFeedbackState;
  className?: string;
}

export function getButtonClass({
  variant = 'secondary',
  size = 'md',
  surface = 'light',
  fullWidth = false,
  selected = false,
  complete = false,
  loading = false,
  className = '',
}: SharedButtonProps): string {
  const classes = ['sc-btn', `sc-btn--${variant}`];

  if (variant !== 'icon' && variant !== 'seg' && variant !== 'tab' && variant !== 'tile' && variant !== 'step' && variant !== 'link') {
    classes.push(`sc-btn--${size}`);
  }
  if (surface === 'dark') classes.push('sc-btn--dark');
  if (fullWidth) classes.push('sc-btn--full');
  if (selected) classes.push('is-selected');
  if (complete) classes.push('is-complete');
  if (loading) classes.push('is-loading');
  if (className) classes.push(className);

  return classes.join(' ');
}

export interface ButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'color'>,
    SharedButtonProps {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    type = 'button',
    variant = 'secondary',
    size = 'md',
    surface = 'light',
    fullWidth = false,
    selected = false,
    complete = false,
    loading = false,
    feedbackState,
    disabled = false,
    className = '',
    children,
    ...rest
  },
  ref
) {
  const isDisabled = disabled;
  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      data-state={feedbackState}
      className={getButtonClass({
        variant,
        size,
        surface,
        fullWidth,
        selected,
        complete,
        loading,
        className,
      })}
      {...rest}
    >
      {loading && <span className="sc-btn__spinner" aria-hidden="true" />}
      {children}
    </button>
  );
});

export interface ButtonLinkProps extends NavLinkProps, SharedButtonProps {}

export function ButtonLink({
  variant = 'primary',
  size = 'md',
  surface = 'light',
  fullWidth = false,
  selected = false,
  loading = false,
  feedbackState,
  className = '',
  children,
  ...rest
}: ButtonLinkProps) {
  return (
    <NavLink
      data-state={feedbackState}
      aria-busy={loading || undefined}
      className={getButtonClass({
        variant,
        size,
        surface,
        fullWidth,
        selected,
        loading,
        className,
      })}
      {...rest}
    >
      {loading && <span className="sc-btn__spinner" aria-hidden="true" />}
      {children}
    </NavLink>
  );
}

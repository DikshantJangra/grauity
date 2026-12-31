import React, { forwardRef, useEffect, useRef, useState } from 'react';
import ReactDOM from 'react-dom';

import GrauityLazyMotion from '../../../common/motion';
import { useDisableBodyScroll } from '../../../hooks';
import ThemeScope from '../ThemeScope';
import {
    StyledOverlay,
    StyledOverlayContent,
    StyledOverlayContentChildren,
} from './Overlay.styles';
import { OverlayProps } from './types';

const FOCUSABLE_SELECTOR =
    '[href], button, input, select, textarea, iframe, summary, [contenteditable], [tabindex]';

const Overlay = forwardRef<HTMLDivElement, OverlayProps>((props, ref) => {
    const {
        children,
        onOverlayClick = () => {},
        shouldDisableScroll = false,
        shouldTintOverlay = false,
        shouldBlurOverlay = false,
        overlayColor = 'var(--bg-subtle-alpha-overlay, #16191dcc)',
        shouldCenterContent = false,
        animationDuration = 0.5,
        className,
        position = { top: 0, left: 0 },
        shouldFocusOnFirstElement = true,
        shouldTrapFocus = false,
        shouldReturnFocus = false,
        style = {},
        ...rest
    } = props;

    const childrenRef = useRef<HTMLDivElement>();

    // read during render, before any autoFocus inside the overlay moves focus
    const [previousFocus] = useState(
        () => document.activeElement as HTMLElement
    );

    useDisableBodyScroll(shouldDisableScroll);

    useEffect(() => {
        if (shouldFocusOnFirstElement && childrenRef.current) {
            const firstFocusableElement = childrenRef.current.querySelector(
                'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
            ) as HTMLElement;

            if (firstFocusableElement) {
                firstFocusableElement.focus();
            }
        }

        // the trap only holds once focus is inside it
        if (
            shouldTrapFocus &&
            !childrenRef.current.contains(document.activeElement)
        ) {
            childrenRef.current.focus({ preventScroll: true });
        }

        return () => {
            // only if closing dropped focus, so it is never taken from elsewhere
            if (shouldReturnFocus && document.activeElement === document.body) {
                previousFocus?.focus();
            }
        };
    }, []);

    const focusEdge = (fromEnd: boolean) => {
        const elements = Array.from(
            childrenRef.current.querySelectorAll<HTMLElement>(
                FOCUSABLE_SELECTOR
            )
        ).filter((element) => element.getAttribute('tabindex') !== '-1');

        if (fromEnd) {
            elements.reverse();
        }

        // focus() does nothing on disabled or hidden elements, so try until one sticks
        const hasFocused = elements.some((element) => {
            element.focus();
            return document.activeElement === element;
        });

        if (!hasFocused) {
            childrenRef.current.focus();
        }
    };

    // Tabbing past either end lands on a guard, which wraps focus around.
    const renderFocusGuard = (fromEnd: boolean) =>
        shouldTrapFocus && (
            <div
                // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
                tabIndex={0}
                style={{ position: 'fixed' }}
                onFocus={() => focusEdge(fromEnd)}
                data-testid="testid-focus-guard"
            />
        );

    const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
        const target = e.target as Node;

        // a backdrop press must not move focus out. The currentTarget check
        // skips events bubbling up from portals rendered by the children.
        if (
            shouldTrapFocus &&
            e.currentTarget.contains(target) &&
            !childrenRef.current.contains(target)
        ) {
            e.preventDefault();
        }
    };

    const handleOverlayClick = (e: React.MouseEvent<HTMLDivElement>) => {
        if (
            childrenRef.current &&
            childrenRef.current.contains(e.target as Node)
        ) {
            return;
        }
        if (e.currentTarget.contains(e.target as Node)) {
            onOverlayClick();
        }
        e.stopPropagation();
    };

    const motionProps = {
        initial: 'hidden',
        animate: 'visible',
        exit: 'exit',
        variants: {
            hidden: { opacity: 0 },
            visible: { opacity: 1 },
            exit: { opacity: 0 },
        },
        transition: { duration: animationDuration },
    };

    return ReactDOM.createPortal(
        <GrauityLazyMotion>
            <StyledOverlay
                ref={ref}
                onClick={handleOverlayClick}
                onMouseDown={handleMouseDown}
                $shouldTintOverlay={shouldTintOverlay}
                $shouldBlurOverlay={shouldBlurOverlay}
                $overlayColor={overlayColor}
                className={className}
                data-testid="testid-overlay"
                {...rest}
                {...motionProps}
            >
                <ThemeScope
                    as={StyledOverlayContent}
                    $top={position.top}
                    $left={position.left}
                    $bottom={position.bottom}
                    $shouldCenterContent={shouldCenterContent}
                    style={style}
                >
                    {renderFocusGuard(true)}
                    <StyledOverlayContentChildren
                        ref={childrenRef}
                        tabIndex={shouldTrapFocus ? -1 : undefined}
                    >
                        {children}
                    </StyledOverlayContentChildren>
                    {renderFocusGuard(false)}
                </ThemeScope>
            </StyledOverlay>
        </GrauityLazyMotion>,
        document.body
    );
});

export default Overlay;

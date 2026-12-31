import '@testing-library/jest-dom';

import { act, fireEvent, render } from '@testing-library/react';
import React from 'react';

import Overlay from './Overlay';

describe('Overlay Component', () => {
    it('disables body scroll when shouldDisableScroll is true', () => {
        render(
            <div style={{ height: '200vh', width: '200vw' }}>
                <Overlay shouldDisableScroll>
                    <div style={{ height: '2000px' }}>Content</div>
                    <div style={{ height: '2000px' }}>Content</div>
                    <div style={{ height: '2000px' }}>Content</div>
                </Overlay>
            </div>
        );
        expect(document.body).toHaveStyle('overflow: hidden');
    });

    it('does not disable body scroll when shouldDisableScroll is false', () => {
        render(
            <div style={{ height: '200vh', width: '200vw' }}>
                <Overlay shouldDisableScroll={false}>
                    <div style={{ height: '2000px' }}>Content</div>
                    <div style={{ height: '2000px' }}>Content</div>
                    <div style={{ height: '2000px' }}>Content</div>
                </Overlay>
            </div>
        );
        expect(document.body).not.toHaveStyle('overflow: hidden');
    });

    const getByText = (text: string) =>
        Array.from(document.querySelectorAll('button')).find(
            (button) => button.textContent === text
        );

    const getGuards = () =>
        document.querySelectorAll<HTMLElement>(
            '[data-testid="testid-focus-guard"]'
        );

    it('wraps focus around at both ends, skipping unfocusable elements', () => {
        render(
            <Overlay shouldTrapFocus>
                <button type="button" disabled>
                    disabled
                </button>
                <button type="button">first</button>
                <button type="button">last</button>
                <button type="button" tabIndex={-1}>
                    skipped
                </button>
            </Overlay>
        );
        const [start, end] = Array.from(getGuards());

        act(() => end.focus());
        expect(getByText('first')).toHaveFocus();

        act(() => start.focus());
        expect(getByText('last')).toHaveFocus();
    });

    it('keeps focus inside when there is nothing focusable', () => {
        render(
            <Overlay shouldTrapFocus>
                <p>text only</p>
            </Overlay>
        );
        const content = document.querySelector('p').parentElement;
        expect(content).toHaveFocus();

        act(() => getGuards()[1].focus());
        expect(content).toHaveFocus();
    });

    it('prevents a backdrop press from moving focus', () => {
        render(
            <Overlay shouldTrapFocus>
                <button type="button">first</button>
            </Overlay>
        );
        const backdrop = getGuards()[0].parentElement;

        expect(fireEvent.mouseDown(backdrop)).toBe(false);
        expect(fireEvent.mouseDown(getByText('first'))).toBe(true);
    });

    it('does not trap focus by default', () => {
        render(
            <Overlay>
                <button type="button">first</button>
            </Overlay>
        );
        expect(getGuards()).toHaveLength(0);
    });

    it('returns focus to the previous element on close', () => {
        const Example = ({ isOpen }: { isOpen: boolean }) => (
            <>
                <button type="button">trigger</button>
                {isOpen && (
                    <Overlay shouldReturnFocus>
                        {/* eslint-disable-next-line jsx-a11y/no-autofocus */}
                        <button type="button" autoFocus>
                            inside
                        </button>
                    </Overlay>
                )}
            </>
        );
        const { rerender } = render(<Example isOpen={false} />);
        act(() => getByText('trigger').focus());

        rerender(<Example isOpen />);
        expect(getByText('inside')).toHaveFocus();

        rerender(<Example isOpen={false} />);
        expect(getByText('trigger')).toHaveFocus();
    });
});

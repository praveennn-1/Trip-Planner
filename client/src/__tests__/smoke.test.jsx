import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
vi.mock("maplibre-gl", () => {
    const MapMock = vi.fn().mockImplementation(() => ({
        addControl: vi.fn(),
        on: vi.fn(),
        remove: vi.fn(),
        isStyleLoaded: vi.fn(() => true),
        getLayer: vi.fn(() => true),
        setLayoutProperty: vi.fn(),
        getSource: vi.fn(() => ({ setData: vi.fn() })),
    }));
    return {
        default: {
            Map: MapMock,
            NavigationControl: vi.fn(),
            Popup: vi.fn().mockImplementation(() => ({
                setLngLat: vi.fn().mockReturnThis(),
                setHTML: vi.fn().mockReturnThis(),
                setDOMContent: vi.fn().mockReturnThis(),
                addTo: vi.fn(),
            })),
        },
    };
});
import { IndiaMapLibre } from "@/components/map/IndiaMapLibre";
describe("BharatYatra UI & India Map Suite", () => {
    it("renders Button and Card with video-inspired theme", () => {
        render(<Card>
        <Button variant="saffron">Plan a Trip</Button>
      </Card>);
        expect(screen.getByRole("button", { name: "Plan a Trip" })).toBeInTheDocument();
    });
    it("renders IndiaMapLibre with Street and Satellite map mode switcher", () => {
        render(<IndiaMapLibre places={[]}/>);
        const container = screen.getByTestId("maplibre-container");
        expect(container).toHaveAttribute("data-map-mode", "street");
        const satBtn = screen.getByRole("button", { name: /Satellite/i });
        fireEvent.click(satBtn);
        expect(container).toHaveAttribute("data-map-mode", "satellite");
    });
});

import { describe, it, expect } from "vitest";
import { bucketFor, scorePrediction } from "../../src/services/predictionsService.js";

describe("predictions service", () => {
  describe("bucketFor", () => {
    it("maps 0-5 runs to 0-5", () => {
      expect(bucketFor(0)).toBe("0-5");
      expect(bucketFor(5)).toBe("0-5");
    });

    it("maps 6-10 runs to 6-10", () => {
      expect(bucketFor(6)).toBe("6-10");
      expect(bucketFor(10)).toBe("6-10");
    });

    it("maps 11+ runs to 11+", () => {
      expect(bucketFor(11)).toBe("11+");
      expect(bucketFor(100)).toBe("11+");
    });
  });

  describe("scorePrediction", () => {
    it("gives 10 points for exact bucket match", () => {
      expect(scorePrediction("0-5", 3)).toEqual({ points: 10, isExact: true });
      expect(scorePrediction("6-10", 8)).toEqual({ points: 10, isExact: true });
      expect(scorePrediction("11+", 25)).toEqual({ points: 10, isExact: true });
    });

    it("gives 3 points for adjacent bucket", () => {
      expect(scorePrediction("6-10", 3)).toEqual({ points: 3, isExact: false }); // actual 0-5, pred 6-10 (diff 1)
      expect(scorePrediction("11+", 8)).toEqual({ points: 3, isExact: false });  // actual 6-10, pred 11+ (diff 1)
      expect(scorePrediction("6-10", 12)).toEqual({ points: 3, isExact: false }); // actual 11+, pred 6-10 (diff 1)
    });

    it("gives 0 points for non-adjacent bucket", () => {
      expect(scorePrediction("11+", 3)).toEqual({ points: 0, isExact: false });
      expect(scorePrediction("0-5", 25)).toEqual({ points: 0, isExact: false });
    });
  });
});

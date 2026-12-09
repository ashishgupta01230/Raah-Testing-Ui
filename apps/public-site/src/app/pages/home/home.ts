import { NgClass } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  COMPARISON_ROWS,
  CORRIDOR_EXAMPLES,
  HOW_IT_WORKS_STEPS,
  PRODUCT_FACTS,
  ROLE_CARDS,
  SAFETY_PILLARS,
  TRUST_CUES,
} from './home-content';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink, NgClass],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home.html',
})
export class HomeComponent {
  readonly trustCues = TRUST_CUES;
  readonly comparisonRows = COMPARISON_ROWS;
  readonly steps = HOW_IT_WORKS_STEPS;
  readonly roleCards = ROLE_CARDS;
  readonly corridors = CORRIDOR_EXAMPLES;
  readonly safetyPillars = SAFETY_PILLARS;
  readonly productFacts = PRODUCT_FACTS;
}

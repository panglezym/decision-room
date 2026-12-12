# Decision Room

Put two probability forecasts on the record. Agree on the resolution rule, name evidence that could change each view, and score the outcome when it arrives.

**[Live demo](https://panglezym.github.io/decision-room/)** · [Download offline](https://github.com/panglezym/decision-room/releases/download/v0.1.1/decision-room.html) · [Example record](examples/locked.json)

![Two forecasts about the same sales target with evidence and counterarguments](docs/preview.png)

## Try the historical example

Select **Use sample result**. The two fictional forecasters assigned 75% and 35% to November net sales reaching $17,000. The [sample orders](examples/orders.csv) have $19,800 in payments and $2,500 in refunds, giving $17,300 net. The event occurred. These rows also power [Ask My Data](https://panglezym.github.io/ask-my-data/).

| Forecast | Probability of Yes | Brier score |
| --- | ---: | ---: |
| Growth | 75% | 0.0625 |
| Operations | 35% | 0.4225 |

For a binary event the score is the square of the difference between probability and outcome, with Yes as 1 and No as 0. Smaller is better. Both probabilities refer to the same event and can vary independently. A single result tells you little about long-run calibration. The bundled dates, opinions and outcome form a fictional replay.

## Make a forecast

1. Select **New question**. Enter a binary question, a measurable rule and a future date. For each view, record the probability, supporting evidence and a reason to reconsider.
2. Choose **Lock forecasts** before 00:00 UTC on that date. **Export JSON** and keep the file and its fingerprint separately. Closing this tab discards the in-memory record.
3. Import the file on or after the decision date. Enter the actual outcome and cite the evidence. Export the scored record. The original forecast fingerprint stays intact.

The viewer and CLI recompute SHA-256 fingerprints for the normalized forecast and outcome. A fingerprint lets you check a file against a separately retained original. It cannot authenticate an author, prove the time, prevent someone replacing the whole file or verify that an outcome is true. The clock comes from the device. Records include all text you enter. No model, storage service, or account is involved.

## Command line

Use Node.js 24+ with no packages. Verify the bundled record, then edit a copy of [forecast.json](examples/forecast.json) with a future date and your own evidence.

~~~sh
node cli.js verify examples/resolved.json
node cli.js lock my-forecast.json > locked.json
# Run after the deadline, replacing the example answer and evidence.
node cli.js resolve locked.json yes "Monthly report, row 5" > scored.json
node cli.js verify scored.json
~~~

Use a different output filename so shell redirection preserves the input. The CLI returns a nonzero exit status on invalid data, early resolution or a fingerprint mismatch.

Run `node --test tests/*.test.js` to check timing, evidence, scoring and file integrity. Run `python3 -B tools/build.py` with Python 3.9+ to rebuild the standalone page.

## License

Source-available under the [PolyForm Noncommercial License 1.0.0](LICENSE.md). Commercial use requires separate permission from [panglezym](https://github.com/panglezym). [Request a commercial license](https://github.com/panglezym/decision-room/issues/new?title=Commercial%20license%20inquiry) with a brief, non-confidential description of the intended use.

## More from the same author

[See the sales data](https://panglezym.github.io/ask-my-data/) · [Follow @panglezym on GitHub](https://github.com/panglezym)

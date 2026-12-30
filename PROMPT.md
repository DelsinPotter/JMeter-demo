I'm building a small JMeter performance testing framework for a QA job task. They'll review test plan structure, parameterization, test data, assertions, command-line runs and reporting. Keep it clean and simple, since I need to explain every choice in an interview.

Use https://restful-booker.herokuapp.com only. Max 10 users and 3 minutes per run.

First, check that Java, JMeter, Python and Git work. Then call each endpoint once to see what it really returns, because this API has bugs on purpose and resets every 10 minutes. Show me a short plan and wait for my OK before building.

What I want:
- One .jmx file, with smoke.properties (1 user, 1 loop) and load.properties (10 users, 30s ramp-up, 3 min)
- Flow: log in once per user, then create, get, update and delete a booking. Take the booking ID from the create response, and skip the later steps if login or create fails
- Each step in its own Transaction Controller, with random think time not counted in the results
- Nothing hardcoded: host, users, timings and credentials all come from properties
- Booking data from a CSV with a relative path, and dates generated on the fly
- A status code check on every request, plus one useful JSON check where there's a response body
- run.sh and run.bat that run JMeter from the command line and save an HTML report in a new timestamped folder each time
- A small Python script that fails the run if p95 is over 2 seconds or errors are over 1%
- A GitHub Actions workflow that runs the smoke test only

When it's built, run smoke and fix any issues. Break one assertion on purpose to prove it fails, then put it back. Then run load once and save that report in docs/sample-report.

Write a README in plain English: how to run it, folder structure, why I made these choices, a results table from the real run, what the results mean, and limitations. Never make up numbers. If a limit is missed, tell me instead of changing it.

Make small, clear commits, and keep raw results, logs and local paths out of Git. Don't push to GitHub until I say so.
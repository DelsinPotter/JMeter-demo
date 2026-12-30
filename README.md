# Restful Booker performance test

A small JMeter framework that tests the booking flow of
[Restful Booker](https://restful-booker.herokuapp.com), a public practice API.

Each user logs in once, then keeps creating, reading, updating and deleting a booking.

| Profile | Users | Ramp-up | Length | Purpose |
|---|---|---|---|---|
| smoke | 1 | 1 s | 1 loop | Does everything work? |
| load | 10 | 30 s | 3 minutes | How does it behave with several users? |

A run fails if **p95 is over 2 seconds** or **errors are over 1%**.
(p95 is the time that 95% of requests were faster than.)

## How to run it

You need Java 8 or newer, JMeter 5.6.3 and Python 3.8 or newer, with `jmeter` and `python` on your PATH.
I used Java 21 and Python 3.14.

```
# Windows
.\run.bat smoke
.\run.bat load

# Linux, macOS or Git Bash
./run.sh smoke
./run.sh load
```

Each run creates a new folder such as `results/load_20261230-143210/`, which contains:

- `report/index.html`: the HTML report
- `results.jtl`: one line per request
- `jmeter.log`: JMeter's own log

You can override any setting for one run:

```
./run.sh smoke -Jauth.username=someone -Jauth.password=secret
```

To open the plan in the JMeter window with its settings loaded:

```
jmeter -q config/smoke.properties -t test-plan/booking.jmx
```

Please stay within 10 users and 3 minutes. This is a free, shared API.

## Folder structure

```
test-plan/booking.jmx         The test plan
config/smoke.properties       Settings for the smoke test
config/load.properties        Settings for the load test
data/bookings.csv             Booking data
scripts/check_results.py      Passes or fails a run
run.sh, run.bat               Start a run from the command line
.github/workflows/smoke.yml   Runs the smoke test on GitHub
docs/sample-report/           HTML report from the load run below
results/                      Created by each run, not stored in Git
```

## The flow

| Step | Request | Status check | JSON check |
|---|---|---|---|
| 01 Login | `POST /auth` | 200 | there is a token |
| 02 Create Booking | `POST /booking` | 200 | the booking ID is a number |
| 03 Get Booking | `GET /booking/{id}` | 200 | the first name is the one we sent |
| 04 Update Booking | `PUT /booking/{id}` | 200 | the price is the new one |
| 05 Delete Booking | `DELETE /booking/{id}` | 201 | none, the reply is plain text |

- If login fails, that user stops.
- If create fails, the user skips get, update and delete, and starts the next loop.

### API quirks

I called each endpoint once before building. The checks match what the API really does:

- A login with a wrong password still returns **200**, just without a token. A status check alone would miss it.
- Create returns 200, where 201 would be usual.
- Delete returns 201, where 200 or 204 would be usual.

## Why I made these choices

- **One test plan, two settings files.** Smoke and load run exactly the same steps. Only the numbers change, so there is no second plan to keep in sync.
- **Log in once per user.** Real users don't log in before every action, and doing so would make login look busier than it is.
- **Booking ID from the create response.** Each user only touches bookings they made, so users don't get in each other's way.
- **One Transaction Controller per step.** The report shows business steps by name. With one request per step the times match the request times, but a step can grow later without changing the report.
- **Random think time of 1 to 3 seconds.** People pause between actions. The pause is left out of the results because it isn't the server's time.
- **CSV for names and prices, dates made on the fly.** Fixed dates would end up in the past. Check-in is 1 to 30 days ahead and check-out 31 to 60, so check-out is always later.
- **Few, useful checks.** Each JSON check answers "did this step really work?".
- **Command line for runs.** The JMeter window uses extra memory and can affect timings, so I only use it for editing.
- **A separate Python check.** JMeter finishes "successfully" even when requests fail. The script turns the limits into a clear pass or fail that GitHub Actions understands.
- **p95 instead of the average.** An average can hide a slow group of requests. The script checks p95 for all requests together and for each request type.
- **Smoke only on GitHub.** Pushing code should not put load on a public API, and GitHub's shared machines are not steady enough for load timings.

The login in the settings files is the public one from the API's own documentation. Real credentials would come from
environment variables or GitHub secrets, never from Git.

## Results from a real load run

Run on 30 December 2026 from a Windows 11 PC: 10 users, 30 s ramp-up, 3 minutes. Times are in milliseconds.

| Request | Count | Errors | Average | Median | p95 | Max | p95 limit (2000) |
|---|---|---|---|---|---|---|---|
| POST /auth | 10 | 0 | 1107 | 961 | **2268** | 2268 | **Missed** |
| POST /booking | 172 | 0 | 430 | 329 | 1172 | 1795 | Met |
| GET /booking/{id} | 169 | 0 | 404 | 323 | 1032 | 1391 | Met |
| PUT /booking/{id} | 168 | 0 | 408 | 334 | 988 | 1560 | Met |
| DELETE /booking/{id} | 166 | 0 | 418 | 319 | 1146 | 1434 | Met |
| **All requests** | **685** | **0 (0%)** | **425** | **324** | **1026** | **2268** | **Met** |

Throughput was 3.9 requests per second.

**Overall result: FAIL**, because login on its own missed the p95 limit. I did not change the limit or rerun the test to get a pass.

To see the full report, download the project and open `docs/sample-report/index.html` in a browser.

## What the results mean

- **The booking steps were stable.** There were no errors, and half of all requests finished within about a third of a second.
- **The login miss comes from one request.** With only 10 logins, p95 is simply the slowest one. It took 2268 ms, and 1919 ms of that was spent opening the connection. The other nine took 934 to 1172 ms.
- **That slow login was the first connection of the run.** The same thing happened in the smoke runs, where opening the first connection took about 2 seconds. The likely cause is JMeter starting up cold, not the login endpoint, but I have not proved that.
- **New connections are the main cost.** Requests that reused a connection had a median of 323 ms. The 20 booking requests that had to reconnect had a median of 1092 ms.
- **Some slow requests came from waiting on the server or network.** 22 of the 655 requests that reused a connection still took over 1 second.

### The smoke test currently fails its p95 limit

In every smoke run on my PC, all five requests worked but login took 2.1 to 2.4 seconds, so the run was marked as failed.
With five requests, p95 is just the slowest one, which is always that first connection.
A fair fix would be a warm-up request before measuring starts. I have left it as it is so the result stays honest.

## Limitations

- **Small load.** 10 users for 3 minutes shows normal behaviour. It does not find the breaking point or slow problems such as memory leaks.
- **One run, one place.** The times include my internet connection. Several runs would be needed to call this a baseline.
- **Shared API.** Other people use it at the same time, and I can't see its CPU, memory or logs, so I can't prove why something was slow.
- **The API resets every 10 minutes.** A reset during a run could delete bookings and cause errors that are not about speed.
- **Delete is only checked by status.** The test does not request the booking again to confirm it is gone.
- **Transaction rows in the report.** When time runs out, JMeter adds a few empty 0 ms transaction rows (9 in this run). For exact numbers use the request rows, as the table above and the Python script do.
- **The GitHub workflow has not run yet.** It will run for the first time when this project is pushed.

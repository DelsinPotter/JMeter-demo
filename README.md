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

Each run creates a new folder such as `results/load_20261230-144250/`, which contains:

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

Before the users start, one warm-up request (`GET /ping`) runs. It is left out of the results if it works, and shows up as an error if it fails.

- If login fails, that user stops.
- If create fails, the user skips get, update and delete, and starts the next loop.

### API quirks

I called each endpoint once before building. The checks match what the API really does:

- A login with a wrong password still returns **200**, just without a token. A status check alone would miss it.
- Create returns 200, where 201 would be usual.
- Delete returns 201, where 200 or 204 would be usual.

## Why I made these choices

- **One test plan, two settings files.** Smoke and load run exactly the same steps. Only the numbers change, so there is no second plan to keep in sync.
- **A warm-up request.** The first connection JMeter opens is slow because JMeter itself has just started. That is not the API's speed, so it is not measured. Each user's own login connection still is.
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
| POST /auth | 10 | 0 | 1321 | 1172 | **2383** | 2383 | **Missed** |
| POST /booking | 176 | 0 | 350 | 307 | 542 | 1529 | Met |
| GET /booking/{id} | 175 | 0 | 370 | 305 | 646 | 3664 | Met |
| PUT /booking/{id} | 169 | 0 | 367 | 306 | 932 | 1160 | Met |
| DELETE /booking/{id} | 167 | 0 | 330 | 304 | 439 | 937 | Met |
| **All requests** | **697** | **0 (0%)** | **368** | **305** | **920** | **3664** | **Met** |

Throughput was 3.9 requests per second.

**Overall result: FAIL**, because login on its own missed the p95 limit. I did not change the limit or keep rerunning the test to get a pass.

To see the full report, download the project and open `docs/sample-report/index.html` in a browser.

## What the results mean

- **The booking steps were stable.** There were no errors, and half of all requests finished within about a third of a second.
- **The login miss comes from one request.** With only 10 logins, p95 is simply the slowest one. It took 2383 ms, and 1991 ms of that was spent opening the connection. The other nine took 1034 to 1631 ms.
- **New connections are the main cost.** Requests that reused a connection had a median of 305 ms. The 20 booking requests that had to reconnect had a median of about 930 ms, and the slowest request of the run (3664 ms) was one of them.
- **I can't say why that one connection was slow.** It could be my network or the server. Finding out would need more runs, from more than one place.

### Before and after the warm-up request

I ran load twice: once without the warm-up, and once after adding it. Both runs failed on login only.

| | Without warm-up | With warm-up |
|---|---|---|
| Requests / errors | 685 / 0 | 697 / 0 |
| First login | 2268 ms | 1087 ms |
| Slowest login (same as login p95) | 2268 ms (1st login) | 2383 ms (4th login) |
| p95, all requests | 1026 ms | 920 ms |

The warm-up fixed the slow first login, but a later login was slow for another reason.
The other differences are probably normal variation between runs.

The smoke test failed the p95 limit before the warm-up, with logins of 2.1 to 2.4 seconds. In the one smoke run since,
it passed with a login of 1099 ms. With only five requests, one slow connection can still fail it.

## Limitations

- **Small load.** 10 users for 3 minutes shows normal behaviour. It does not find the breaking point or slow problems such as memory leaks.
- **Few runs, one place.** The times include my internet connection. More runs would be needed to call this a baseline.
- **Too few logins for a good p95.** With 10 logins, one slow request decides the result.
- **Slightly over 3 minutes in total.** Users are active for 3 minutes. With the warm-up, JMeter's own summary shows 3 minutes 5 seconds.
- **Shared API.** Other people use it at the same time, and I can't see its CPU, memory or logs, so I can't prove why something was slow.
- **The API resets every 10 minutes.** A reset during a run could delete bookings and cause errors that are not about speed.
- **Delete is only checked by status.** The test does not request the booking again to confirm it is gone.
- **Transaction rows in the report.** When time runs out, JMeter adds a few empty 0 ms transaction rows (9 in this run). For exact numbers use the request rows, as the table above and the Python script do.
- **The GitHub workflow has not run yet.** It will run for the first time when this project is pushed.

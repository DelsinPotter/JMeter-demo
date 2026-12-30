/*
   Licensed to the Apache Software Foundation (ASF) under one or more
   contributor license agreements.  See the NOTICE file distributed with
   this work for additional information regarding copyright ownership.
   The ASF licenses this file to You under the Apache License, Version 2.0
   (the "License"); you may not use this file except in compliance with
   the License.  You may obtain a copy of the License at

       http://www.apache.org/licenses/LICENSE-2.0

   Unless required by applicable law or agreed to in writing, software
   distributed under the License is distributed on an "AS IS" BASIS,
   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   See the License for the specific language governing permissions and
   limitations under the License.
*/
var showControllersOnly = false;
var seriesFilter = "";
var filtersOnlySampleSeries = true;

/*
 * Add header in statistics table to group metrics by category
 * format
 *
 */
function summaryTableHeader(header) {
    var newRow = header.insertRow(-1);
    newRow.className = "tablesorter-no-sort";
    var cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 1;
    cell.innerHTML = "Requests";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 3;
    cell.innerHTML = "Executions";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 7;
    cell.innerHTML = "Response Times (ms)";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 1;
    cell.innerHTML = "Throughput";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 2;
    cell.innerHTML = "Network (KB/sec)";
    newRow.appendChild(cell);
}

/*
 * Populates the table identified by id parameter with the specified data and
 * format
 *
 */
function createTable(table, info, formatter, defaultSorts, seriesIndex, headerCreator) {
    var tableRef = table[0];

    // Create header and populate it with data.titles array
    var header = tableRef.createTHead();

    // Call callback is available
    if(headerCreator) {
        headerCreator(header);
    }

    var newRow = header.insertRow(-1);
    for (var index = 0; index < info.titles.length; index++) {
        var cell = document.createElement('th');
        cell.innerHTML = info.titles[index];
        newRow.appendChild(cell);
    }

    var tBody;

    // Create overall body if defined
    if(info.overall){
        tBody = document.createElement('tbody');
        tBody.className = "tablesorter-no-sort";
        tableRef.appendChild(tBody);
        var newRow = tBody.insertRow(-1);
        var data = info.overall.data;
        for(var index=0;index < data.length; index++){
            var cell = newRow.insertCell(-1);
            cell.innerHTML = formatter ? formatter(index, data[index]): data[index];
        }
    }

    // Create regular body
    tBody = document.createElement('tbody');
    tableRef.appendChild(tBody);

    var regexp;
    if(seriesFilter) {
        regexp = new RegExp(seriesFilter, 'i');
    }
    // Populate body with data.items array
    for(var index=0; index < info.items.length; index++){
        var item = info.items[index];
        if((!regexp || filtersOnlySampleSeries && !info.supportsControllersDiscrimination || regexp.test(item.data[seriesIndex]))
                &&
                (!showControllersOnly || !info.supportsControllersDiscrimination || item.isController)){
            if(item.data.length > 0) {
                var newRow = tBody.insertRow(-1);
                for(var col=0; col < item.data.length; col++){
                    var cell = newRow.insertCell(-1);
                    cell.innerHTML = formatter ? formatter(col, item.data[col]) : item.data[col];
                }
            }
        }
    }

    // Add support of columns sort
    table.tablesorter({sortList : defaultSorts});
}

$(document).ready(function() {

    // Customize table sorter default options
    $.extend( $.tablesorter.defaults, {
        theme: 'blue',
        cssInfoBlock: "tablesorter-no-sort",
        widthFixed: true,
        widgets: ['zebra']
    });

    var data = {"OkPercent": 100.0, "KoPercent": 0.0};
    var dataset = [
        {
            "label" : "FAIL",
            "data" : data.KoPercent,
            "color" : "#FF6347"
        },
        {
            "label" : "PASS",
            "data" : data.OkPercent,
            "color" : "#9ACD32"
        }];
    $.plot($("#flot-requests-summary"), dataset, {
        series : {
            pie : {
                show : true,
                radius : 1,
                label : {
                    show : true,
                    radius : 3 / 4,
                    formatter : function(label, series) {
                        return '<div style="font-size:8pt;text-align:center;padding:2px;color:white;">'
                            + label
                            + '<br/>'
                            + Math.round10(series.percent, -2)
                            + '%</div>';
                    },
                    background : {
                        opacity : 0.5,
                        color : '#000'
                    }
                }
            }
        },
        legend : {
            show : true
        }
    });

    // Creates APDEX table
    createTable($("#apdexTable"), {"supportsControllersDiscrimination": true, "overall": {"data": [0.9282088469905729, 500, 1500, "Total"], "isController": false}, "titles": ["Apdex", "T (Toleration threshold)", "F (Frustration threshold)", "Label"], "items": [{"data": [0.9261363636363636, 500, 1500, "02 Create Booking"], "isController": true}, {"data": [0.9447674418604651, 500, 1500, "03 Get Booking"], "isController": true}, {"data": [0.9345238095238095, 500, 1500, "04 Update Booking"], "isController": true}, {"data": [0.9367469879518072, 500, 1500, "DELETE /booking/{id}"], "isController": false}, {"data": [0.9345238095238095, 500, 1500, "PUT /booking/{id}"], "isController": false}, {"data": [0.9244186046511628, 500, 1500, "POST /booking"], "isController": false}, {"data": [0.45, 500, 1500, "POST /auth"], "isController": false}, {"data": [0.45, 500, 1500, "01 Login"], "isController": true}, {"data": [0.9437869822485208, 500, 1500, "GET /booking/{id}"], "isController": false}, {"data": [0.9375, 500, 1500, "05 Delete Booking"], "isController": true}]}, function(index, item){
        switch(index){
            case 0:
                item = item.toFixed(3);
                break;
            case 1:
            case 2:
                item = formatDuration(item);
                break;
        }
        return item;
    }, [[0, 0]], 3);

    // Create statistics table
    createTable($("#statisticsTable"), {"supportsControllersDiscrimination": true, "overall": {"data": ["Total", 685, 0, 0.0, 425.08467153284664, 291, 2268, 324.0, 885.1999999999992, 1025.5999999999995, 1389.28, 3.8609603363826466, 3.320566800250258, 1.2696077602484541], "isController": false}, "titles": ["Label", "#Samples", "FAIL", "Error %", "Average", "Min", "Max", "Median", "90th pct", "95th pct", "99th pct", "Transactions/s", "Received", "Sent"], "items": [{"data": ["02 Create Booking", 176, 0, 0.0, 420.4374999999999, 0, 1795, 326.0, 887.6000000000006, 1172.15, 1446.9599999999955, 1.0111455819832242, 0.912013772190624, 0.4144359344478915], "isController": true}, {"data": ["03 Get Booking", 172, 0, 0.0, 396.47674418604663, 0, 1391, 322.0, 534.5000000000001, 1027.4999999999998, 1334.0600000000009, 1.0031143200401247, 0.8820592074376261, 0.19332367641398293], "isController": true}, {"data": ["04 Update Booking", 168, 0, 0.0, 407.68452380952385, 293, 1560, 334.0, 616.3999999999997, 987.6499999999996, 1324.7100000000007, 0.9940122594845338, 0.8901110756928502, 0.45083360390090643], "isController": true}, {"data": ["DELETE /booking/{id}", 166, 0, 0.0, 418.28915662650604, 291, 1434, 319.0, 820.3000000000013, 1145.7500000000005, 1407.2000000000005, 1.0060118297294676, 0.7342802129290701, 0.24939013373594007], "isController": false}, {"data": ["PUT /booking/{id}", 168, 0, 0.0, 407.68452380952385, 293, 1560, 334.0, 616.3999999999997, 987.6499999999996, 1324.7100000000007, 1.0001309695317244, 0.895590214938861, 0.45360874080236696], "isController": false}, {"data": ["POST /booking", 172, 0, 0.0, 430.21511627906966, 298, 1795, 328.5, 908.4000000000009, 1172.35, 1465.0400000000045, 1.0012107665083358, 0.924054188713677, 0.41990732251792867], "isController": false}, {"data": ["POST /auth", 10, 0, 0.0, 1106.6, 934, 2268, 960.5, 2158.4000000000005, 2268.0, 2268.0, 0.3635041802980734, 0.2739060796074155, 0.0951358596873864], "isController": false}, {"data": ["01 Login", 10, 0, 0.0, 1106.6, 934, 2268, 960.5, 2158.4000000000005, 2268.0, 2268.0, 0.35874439461883406, 0.2703195067264574, 0.09389013452914798], "isController": true}, {"data": ["GET /booking/{id}", 169, 0, 0.0, 403.50887573964485, 294, 1391, 323.0, 536.0, 1032.0, 1336.400000000001, 0.9876514350166264, 0.8838788640401373, 0.19372249624517132], "isController": false}, {"data": ["05 Delete Booking", 168, 0, 0.0, 413.30952380952385, 0, 1434, 319.0, 796.0999999999993, 1136.2499999999984, 1406.4, 1.0019860795505378, 0.7226353985876768, 0.24543510164492716], "isController": true}]}, function(index, item){
        switch(index){
            // Errors pct
            case 3:
                item = item.toFixed(2) + '%';
                break;
            // Mean
            case 4:
            // Mean
            case 7:
            // Median
            case 8:
            // Percentile 1
            case 9:
            // Percentile 2
            case 10:
            // Percentile 3
            case 11:
            // Throughput
            case 12:
            // Kbytes/s
            case 13:
            // Sent Kbytes/s
                item = item.toFixed(2);
                break;
        }
        return item;
    }, [[0, 0]], 0, summaryTableHeader);

    // Create error table
    createTable($("#errorsTable"), {"supportsControllersDiscrimination": false, "titles": ["Type of error", "Number of errors", "% in errors", "% in all samples"], "items": []}, function(index, item){
        switch(index){
            case 2:
            case 3:
                item = item.toFixed(2) + '%';
                break;
        }
        return item;
    }, [[1, 1]]);

        // Create top5 errors by sampler
    createTable($("#top5ErrorsBySamplerTable"), {"supportsControllersDiscrimination": false, "overall": {"data": ["Total", 685, 0, "", "", "", "", "", "", "", "", "", ""], "isController": false}, "titles": ["Sample", "#Samples", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors"], "items": [{"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}]}, function(index, item){
        return item;
    }, [[0, 0]], 0);

});

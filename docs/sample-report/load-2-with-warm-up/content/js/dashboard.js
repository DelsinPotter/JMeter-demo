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
    createTable($("#apdexTable"), {"supportsControllersDiscrimination": true, "overall": {"data": [0.9650748396293657, 500, 1500, "Total"], "isController": false}, "titles": ["Apdex", "T (Toleration threshold)", "F (Frustration threshold)", "Label"], "items": [{"data": [0.9717514124293786, 500, 1500, "02 Create Booking"], "isController": true}, {"data": [0.9659090909090909, 500, 1500, "03 Get Booking"], "isController": true}, {"data": [0.9655172413793104, 500, 1500, "04 Update Booking"], "isController": true}, {"data": [0.9910179640718563, 500, 1500, "DELETE /booking/{id}"], "isController": false}, {"data": [0.9644970414201184, 500, 1500, "PUT /booking/{id}"], "isController": false}, {"data": [0.9715909090909091, 500, 1500, "POST /booking"], "isController": false}, {"data": [0.4, 500, 1500, "POST /auth"], "isController": false}, {"data": [0.4, 500, 1500, "01 Login"], "isController": true}, {"data": [0.9657142857142857, 500, 1500, "GET /booking/{id}"], "isController": false}, {"data": [0.9911242603550295, 500, 1500, "05 Delete Booking"], "isController": true}]}, function(index, item){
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
    createTable($("#statisticsTable"), {"supportsControllersDiscrimination": true, "overall": {"data": ["Total", 697, 0, 0.0, 368.07317073170697, 293, 3664, 305.0, 417.0, 920.0, 1248.8399999999992, 3.9066003049053895, 3.365105550371043, 1.2828165635369024], "isController": false}, "titles": ["Label", "#Samples", "FAIL", "Error %", "Average", "Min", "Max", "Median", "90th pct", "95th pct", "99th pct", "Transactions/s", "Received", "Sent"], "items": [{"data": ["02 Create Booking", 177, 0, 0.0, 348.28813559322015, 0, 1529, 306.0, 389.40000000000003, 538.4999999999995, 1213.0999999999995, 1.0039648101825855, 0.9221013086284253, 0.41865656072569074], "isController": true}, {"data": ["03 Get Booking", 176, 0, 0.0, 367.51136363636374, 0, 3664, 305.0, 414.20000000000005, 629.300000000002, 1589.6199999999724, 1.0145437147287537, 0.9035498491875004, 0.19801233556898032], "isController": true}, {"data": ["04 Update Booking", 174, 0, 0.0, 356.0287356321839, 0, 1160, 306.0, 431.5, 931.25, 1151.0, 1.016456073325038, 0.8844758332457079, 0.4479056221996343], "isController": true}, {"data": ["DELETE /booking/{id}", 167, 0, 0.0, 329.69461077844323, 293, 937, 304.0, 384.40000000000003, 439.19999999999993, 910.4799999999998, 1.0008210328233342, 0.7318468687635965, 0.24825052962610045], "isController": false}, {"data": ["PUT /booking/{id}", 169, 0, 0.0, 366.5621301775148, 293, 1160, 306.0, 432.0, 931.5, 1151.6000000000001, 1.0006039147888075, 0.8964417966020912, 0.45396528156046845], "isController": false}, {"data": ["POST /booking", 176, 0, 0.0, 350.26704545454527, 293, 1529, 306.5, 389.6, 542.2500000000005, 1217.1499999999958, 1.0124368665078982, 0.9351659752902127, 0.4245882391220562], "isController": false}, {"data": ["POST /auth", 10, 0, 0.0, 1321.0, 1034, 2383, 1171.5, 2307.8, 2383.0, 2383.0, 0.35185250343056196, 0.26567612856690476, 0.09208639738221738], "isController": false}, {"data": ["01 Login", 10, 0, 0.0, 1321.0, 1034, 2383, 1171.5, 2307.8, 2383.0, 2383.0, 0.35756427217792397, 0.26998896020309654, 0.09358127435906605], "isController": true}, {"data": ["GET /booking/{id}", 175, 0, 0.0, 369.61142857142863, 294, 3664, 305.0, 414.6, 646.3999999999961, 1616.5600000000245, 1.0185136684534306, 0.9122688246788773, 0.19992309312415973], "isController": false}, {"data": ["05 Delete Booking", 169, 0, 0.0, 325.8047337278107, 0, 937, 304.0, 384.0, 438.5, 909.7000000000005, 1.0025092391014196, 0.724405844584374, 0.24572645215539488], "isController": true}]}, function(index, item){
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
    createTable($("#top5ErrorsBySamplerTable"), {"supportsControllersDiscrimination": false, "overall": {"data": ["Total", 697, 0, "", "", "", "", "", "", "", "", "", ""], "isController": false}, "titles": ["Sample", "#Samples", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors"], "items": [{"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}]}, function(index, item){
        return item;
    }, [[0, 0]], 0);

});

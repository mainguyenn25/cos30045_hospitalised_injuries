//load data file annual.csv
d3.csv("data/annual.csv", d => ({
    year: d["Calendar year"],
    totalCases: +d["Count of cases"],
    diedCases: +d["Died_cases"],
    percentage: +d["the percentage of died_cases"]
})
).then(data => {
    drawTrendChart(data);
});


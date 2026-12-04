const drawTrendChart = data => {

    //kpi cards
    d3.select("#annual-total-cases")
        .text(d3.sum(data, d => d.totalCases)
        .toLocaleString());

    d3.select("#annual-died-cases")
        .text(d3.sum(data, d => d.diedCases)
        .toLocaleString());

    //create buttoms
    const trendFilters = [
        {
            id: "totalCases",
            label: "Total Cases",
            isActive: true
        },
        {
            id: "diedCases",
            label: "Died Cases",
            isActive: false
        }
    ];

    //setup inner charts and dimensions
    const margin = { top: 50, right: 120, bottom: 80, left: 120 };
    const width = 1500;
    const height = 1000;

    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    //add svg container
    const svg = d3
        .select("#trend")
        .append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`);

    // Inner chart
    const innerChart = svg
        .append("g")
        .attr(
            "transform",
            `translate(${margin.left},${margin.top})`
        );


    //create tooltip
    const tooltip = d3.select(".tooltip");
    const showTooltip = (event, text) => {
        tooltip
            .attr("hidden", null)
            .classed("show", true)
            .style("position", "fixed")
            .style("z-index", "1000")
            .style("pointer-events", "none")
            .style("padding", "8px 10px")
            .style("border-radius", "4px")
            .style("background", "#23272b")
            .style("color", "#fff")
            .style("font-size", "14px")
            .style("white-space", "pre-line")
            .style("left", `${event.clientX + 12}px`)
            .style("top", `${event.clientY + 12}px`)
            .text(text);
    };
    const hideTooltip = () => tooltip.classed("show", false).attr("hidden", true);

    //create scales
    const xScale = d3.scaleBand()
        .domain(data.map(d => d.year))
        .range([0, innerWidth])
        .padding(0.2);

    const yScale = d3.scaleLinear()
        .range([innerHeight, 0]);

    const percentageScale = d3.scaleLinear()
        .domain([0, d3.max(data, d => d.percentage)])
        .nice()
        .range([innerHeight, 0]);

    //craete axes and add axes
    const bottomAxis = d3.axisBottom(xScale);

    innerChart
        .append("g")
        .attr(
            "transform",
            `translate(0,${innerHeight})`
        )
        .call(bottomAxis);

    innerChart
        .append("text")
        .attr("class", "x-label")
        .attr("x", innerWidth / 2)
        .attr("y", innerHeight + margin.bottom - 4)
        .attr("text-anchor", "middle")
        .text("Year");

    const yAxisGroup = innerChart
        .append("g")
        .attr("class", "y-axis");

    innerChart
        .append("g")
        .attr("class", "percentage-axis")
        .attr("transform", `translate(${innerWidth},0)`)
        .call(
            d3.axisRight(percentageScale)
                .tickFormat(value => `${value}%`)
        );

    // Y Label
    const yLabel = innerChart
        .append("text")
        .attr("class", "y-label")
        .attr("transform", "rotate(-90)")
        .attr("x", -innerHeight / 2)
        .attr("y", -margin.left + 20)
        .attr("text-anchor", "middle")
        .text("Total Cases");

    innerChart
        .append("text")
        .attr("class", "percentage-label")
        .attr("transform", "rotate(90)")
        .attr("x", innerHeight / 2)
        .attr("y", -(innerWidth + margin.right / 2))
        .attr("text-anchor", "middle")
        .text("Percentage of deaths");

    //bars container
    const bars = innerChart.append("g");
    const percentageLine = innerChart
        .append("path")
        .datum(data)
        .attr("class", "percentage-line")
        .attr("fill", "none")
        .attr("stroke", "#4AB7CB")
        .attr("stroke-width", 4)
        .attr(
            "d",
            d3.line()
                .x(d => xScale(d.year) + xScale.bandwidth() / 2)
                .y(d => percentageScale(d.percentage))
        );


    //line percentage
    const percentagePoints = innerChart
        .selectAll(".percentage-point")
        .data(data)
        .join("circle")
        .attr("class", "percentage-point")
        .attr("cx", d => xScale(d.year) + xScale.bandwidth() / 2)
        .attr("cy", d => percentageScale(d.percentage))
        .attr("r", 5)
        .attr("fill", "#4AB7CB")
        .on("pointerenter", (event, d) => {
            showTooltip(
                event,
                `${d.year}\nDied Cases: ${d.diedCases.toLocaleString()} (${d.percentage.toFixed(2)}%)`
            );
        })
        .on("pointermove", (event, d) => {
            showTooltip(
                event,
                `${d.year}\nDied Cases: ${d.diedCases.toLocaleString()} (${d.percentage.toFixed(2)}%)`
            );
        })
        .on("pointerleave", hideTooltip);

    //update function
    const updateChart = metric => {

        yScale.domain([
            0,
            d3.max(data, d => d[metric])
        ]).nice();

        const leftAxis = d3.axisLeft(yScale);

        yAxisGroup
            .transition()
            .duration(1000)
            .call(leftAxis);

        yLabel.text(
            metric === "totalCases"
                ? "Total Cases"
                : "Died Cases"
        );

        bars
            .selectAll(".bar")
            .data(data)
            .join("rect")
            .attr("class", "bar")
            .on("pointerenter", (event, d) => {
                showTooltip(
                    event,
                    `${d.year}\n${metric === "totalCases"
                        ? "Total Cases"
                        : "Died Cases"}: ${d[metric].toLocaleString()}`
                );
            })
            .on("pointermove", (event, d) => {
                showTooltip(
                    event,
                    `${d.year}\n${metric === "totalCases" 
                        ? "Total Cases" 
                        : "Died Cases"}: ${d[metric].toLocaleString()}`
                );
            })
            .on("pointerleave", hideTooltip)
            .transition()
            .duration(1000)
            .attr("x", d => xScale(d.year))
            .attr("width", xScale.bandwidth())
            .attr("y", d => yScale(d[metric]))
            .attr("height",
                d => innerHeight - yScale(d[metric])
            )
            .attr(
                "fill", "#1E4D6D"
            );

        percentageLine.raise();
        percentagePoints.raise();
    };

    // First render
    updateChart("totalCases");

    d3.select("#filters")
        .selectAll(".filter")
        .data(trendFilters)
        .join("button")
        .attr("class",
            d => `filter${d.isActive ? " active" : ""}`
        )
        .text(d => d.label)
        .on("click", (event, d) => {

            if (!d.isActive) {

                trendFilters.forEach(filter => {
                    filter.isActive =
                    filter.id === d.id;
                });

                d3.select("#filters")
                    .selectAll(".filter")
                    .classed(
                        "active",
                        filter => filter.id === d.id
                    );

                updateChart(d.id);
            }
        });
};
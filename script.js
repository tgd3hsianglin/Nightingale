// =========================================
// Monthly Causes of Death During the Crimean War
// =========================================

let rawData = [];

let displayMode = "count";

let svg;
let chartGroup;

let xScale;
let yScale;

const width = 1000;
const height = 700;

const margin = {
    top: 40,
    right: 30,
    bottom: 100,
    left: 70
};

const chartWidth = width - margin.left - margin.right;
const chartHeight = height - margin.top - margin.bottom;
const colors = {
    Disease: "#3B82F6",
    Wounds: "#22C55E",
    Other: "#F97316",
    Remaining: "#ffffff"
};

const tooltip = d3.select("#tooltip");

// =========================================
// Create SVG
// =========================================

function initializeSVG(){
    svg = d3
        .select("#chart")
        .append("svg")
        .attr("width",width)
        .attr("height",height);
    chartGroup = svg
        .append("g")
        .attr(
            "transform",
            `translate(${margin.left},${margin.top})`
        );

}


// =========================================
// Load CSV
// =========================================

Papa.parse("data/nightingale_data.csv",
    {
        download:true,
        header:true,
        dynamicTyping:true,
        complete:function(result){
            rawData = result.data.filter(d=>d.Date);
            initializeSVG();
            updateChart();
        }
    }
);

// =========================================
// Update Chart
// =========================================

function updateChart(){
    chartGroup.selectAll("*").remove();
    let data = processData(rawData);
    createScale(data);
    drawAxis();
    drawBars(data);
    drawLegend();
    initializeInfo();
}

// =========================================
// Update Information Panel
// =========================================

function updateInfo(data){

    const unitValue = document.getElementById("unitValue");
        
    if(displayMode === "count"){
        unitValue.textContent =
            "Persons";
    }
    else{
        unitValue.textContent =
            "Annual deaths / 1,000 soldiers";
    }

    const armyRow = document.getElementById("armyRow");

    if (displayMode === "count") {

        armyRow.style.visibility = "visible";

        document.getElementById("armyValue").textContent =
            Number(data.Army).toLocaleString();

    } else {

        armyRow.style.visibility = "hidden";

    }

    document.getElementById("monthTitle").textContent =
        `${data.Year} ${data.Month}`;

    document.getElementById("diseaseValue").textContent =
        Number(data.Disease).toLocaleString();

    document.getElementById("woundsValue").textContent =
        Number(data.Wounds).toLocaleString();

    document.getElementById("otherValue").textContent =
        Number(data.Other).toLocaleString();

    if(displayMode === "count"){
        document.getElementById("armyValue").textContent =
            Number(data.Army).toLocaleString();
    }
    else{
        document.getElementById("armyValue").textContent = "-";
    }
}

// =========================================
// Process Data
// =========================================

function processData(data){

    if(displayMode==="count"){

        return data.map(d=>({
            Month:d.Month,
            Label: `${d.Month} ${d.Year}`,
            Year: d.Year,
            Army:d.Army,
            Disease:d.Disease,
            Wounds:d.Wounds,
            Other:d.Other,
            Remaining:
                d.Army-
                d.Disease-
                d.Wounds-
                d.Other
        }));
    }

    return data.map(d=>({
        Month:d.Month,
        Label: `${d.Month} ${d.Year}`,
        Year: d.Year,
        Disease:d["Disease.rate"],
        Wounds:d["Wounds.rate"],
        Other:d["Other.rate"]
    }));
}

// =========================================
// Create Scale
// =========================================
function createScale(data){
    xScale = d3.scaleBand().domain(data.map(d => d.Label))
        .range([0,chartWidth])
        .padding(0.2);
    const maxY =
        displayMode==="count"?d3.max(data,d=>d.Army) : d3.max(data,d=>d.Disease + d.Wounds + d.Other);
    yScale = d3.scaleLinear()
        .domain([0,maxY])
        .nice()
        .range([chartHeight,0]);
}

// =========================================
// Draw Axis
// =========================================
function drawAxis(){

    // =========================
    // X Axis
    // =========================
    chartGroup
        .append("g")
        .attr("class", "x-axis")
        .attr("transform", `translate(0,${chartHeight})`)
        .call(
            d3.axisBottom(xScale)
                .tickFormat(d => d.split(" ")[0])
        );
    // =========================
    // Year Separators
    // =========================
    const yearBoundaries = [
        "Jan 1855",
        "Jan 1856"
    ];
    yearBoundaries.forEach(label => {
        const x = xScale(label);
        chartGroup
            .append("line")
            .attr("x1", x - xScale.step()/2)
            .attr("x2", x - xScale.step()/2)
            .attr("y1", 0)
            .attr("y2", chartHeight + 60)
            .attr("stroke", "#999")
            .attr("stroke-width", 1)
            .attr("stroke-dasharray", "4,4");
    });


    // =========================
    // Year Labels
    // =========================
    const yearLabels = [
        {
            year: "1854",
            start: "Apr 1854",
            end: "Dec 1854"
        },
        {
            year: "1855",
            start: "Jan 1855",
            end: "Dec 1855"
        },
        {
            year: "1856",
            start: "Jan 1856",
            end: "Mar 1856"
        }
    ];
    yearLabels.forEach(group => {

        const start = xScale(group.start);
        const end = xScale(group.end);
        const center = (start + end + xScale.bandwidth()) / 2;

        chartGroup
            .append("text")
            .attr("x", center)
            .attr("y", chartHeight + 45)
            .attr("text-anchor", "middle")
            .attr("font-size", "13px")
            .attr("font-weight", "600")
            .attr("fill", "#666")
            .text(group.year);

    });
    chartGroup
        .append("g")
        .call(d3.axisLeft(yScale));
    chartGroup
        .append("text")
        .attr("transform","rotate(-90)")
        .attr("x",-chartHeight/2)
        .attr("y",-50)
        .attr("text-anchor","middle")
        .text(displayMode==="count"?"Number of Soldiers":"Annual Deaths per 1,000 Soldiers");
}

// =========================================
// Draw Stacked Bars
// =========================================

function drawBars(data){
    // Stack Keys
    const keys = displayMode==="count" ? ["Other","Wounds","Disease","Remaining"] : ["Other","Wounds","Disease"];
    // Create Stack
    const stack = d3.stack().keys(keys);
    const series = stack(data);
    
    // Draw Layer
    chartGroup
        .selectAll(".layer")
        .data(series)
        .enter()
        .append("g")
        .attr("class","layer")
        .attr("fill",d=>colors[d.key])
        .attr("stroke", "#333")    
        .attr("stroke-width", 1)
        .each(function(layer){
            drawRects(d3.select(this),layer);
        });

}

// =========================================
// Draw Rectangles
// =========================================

function drawRects(group,layer){
    group
        .selectAll("rect")
        .data(layer)
        .enter()
        .append("rect")
        .attr("x", d=>xScale(d.data.Label))
        .attr("width",xScale.bandwidth())
        .attr("y",chartHeight)
        .attr("height",0)
            .on("mousemove",function(event,d){
                showTooltip(event,d.data);
            }        
        )            
        .on("mouseout",hideTooltip)
        .on("click",function(event,d){
            updateInfo(d.data);
        })
        .transition()
        .duration(900)
        .ease(d3.easeCubicOut)
        .attr("y",d=>yScale(d[1]))
        .attr("height",d=>yScale(d[0])-yScale(d[1]));
}

// =========================================
// Tooltip
// =========================================
function showTooltip(event,d){
    let html = `<strong>${d.Year} ${d.Month}</strong><br><br>`;
    if(displayMode==="count"){
        html +=
        `Disease : ${d.Disease}<br>
         Wounds : ${d.Wounds}<br>
         Other : ${d.Other}<br><br>
         Army Size : ${d.Army.toLocaleString()}`;
    }
    else{
        html +=
        `Disease : ${d.Disease}<br>
         Wounds : ${d.Wounds}<br>
         Other : ${d.Other}`;
    }
    tooltip
        .style("opacity",1)
        .style("left",event.pageX+15+"px")
        .style("top",event.pageY-15+"px")
        .html(html);
}

function hideTooltip(){
    tooltip.style("opacity",0);
}

// =========================================
// Controls - Display Mode
// =========================================
document.getElementById("displayMode").addEventListener("change",function(){ 
            displayMode = this.value; updateChart();
});

// =========================================
// Legend
// =========================================

function drawLegend(){
    svg.selectAll(".legend").remove();
    const legend = svg
    .append("g")
    .attr("class","legend")
    .attr(
        "transform",
        `translate(${width/2 - 180},${height - 25})`
    );
    const items=[
        {
            name:"Disease",
            color:colors.Disease
        },
        {
            name:"Wounds",
            color:colors.Wounds
        },
        {
            name:"Other",
            color:colors.Other
        }
    ];
    if(displayMode==="count"){
        items.push({
            name:"Remaining",
            color:colors.Remaining
        });
    }
    items.forEach((item,i)=>{
        const g = legend
        .append("g")
        .attr(
            "transform",
            `translate(${i*120},0)`
        );

        g.append("rect")
            .attr("width",16)
            .attr("height",16)
            .attr("fill",item.color)
            .attr("stroke","#666");

        g.append("text")
            .attr("x",24)
            .attr("y",13)
            .text(item.name);
    });
}



// =========================================
// Initial Month Information
// =========================================

function initializeInfo(){
    if(rawData.length>0){
        updateInfo(rawData[0]);
    }
}



// =========================================
// Responsive
// =========================================

window.addEventListener("resize",function(){
        chartGroup.selectAll("*").remove();
        drawAxis();
        updateChart();
});
sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator"
], (Controller, JSONModel, Filter, FilterOperator) => {
    "use strict";

    return Controller.extend("training.travelserviceclient.controller.Travel", {
        _oSelectedTravelContext: undefined,

        onInit() {
            // const router = this.getOwnerComponent().getRouter();
            // router.getRoute("RouteTravel").attachPatternMatched(this.onPatternMatched, this);
            const oViewModel = new JSONModel({
                hasSelection: false,
                showHint: true,
                loadedText: "Loading travels...",
                editMode: false
            });

            const oDraftModel = new JSONModel({
                travelNumber: "",
                destination: "",
                description: "",
                startDate: "",
                endDate: "",
                status: "",
                totalPrice: "",
                currency: "",
                customer: ""
            })

            this.getView().setModel(oDraftModel, "draft")
            this.getView().setModel(oViewModel, "view");
        },

        onQueryChange: function () {
            this._applyServerQuery();
        },

        _applyServerQuery: function () {
            const sDestination = this.byId("destinationSearch")
                .getValue()
                .trim();
            const sStatus = this.byId("statusSelect").getSelectedKey();
            const sOrderBy = this.byId("sortSelect").getSelectedKey();
            const aFilters = [];

            if (sStatus !== "All") {
                aFilters.push("status eq '" + sStatus + "'");
            }

            if (sDestination) {
                // OData string literals escape an apostrophe by doubling it.
                const sSafeDestination = sDestination.replaceAll("'", "''");
                function capitalizeFirstLetter(s) {
                    return String(s[0]).toUpperCase() + String(s).slice(1).toLowerCase();
                }
                aFilters.push(
                    "contains(destination,'" +
                    capitalizeFirstLetter(sSafeDestination) + "')"
                );
            }

            // The previously selected row may disappear after filtering.
            this.byId("detailPanel").setBindingContext(null);
            const oViewModel = this.getView().getModel("view");
            oViewModel.setProperty("/hasSelection", false);
            oViewModel.setProperty("/showHint", true);

            const oListBinding = this.byId("travelList")
                .getBinding("items");

            // Changing OData V4 binding parameters triggers a fresh read.
            // undefined REMOVES the $filter when all filters are cleared.
            oListBinding.changeParameters({
                "$filter": aFilters.length ? aFilters.join(" and ") : undefined,
                "$orderby": sOrderBy
            });

        },

        onReset: function () {
            this.byId("destinationSearch").setValue("");
            this.byId("statusSelect").setSelectedKey("All");
            this.byId("sortSelect").setSelectedKey("travelNumber asc");
            this._applyServerQuery();
        },

        onTravelPress: function (oEvent) {
            this._oSelectedTravelContext = oEvent.getSource().getBindingContext();

            // Give the detail Panel the SAME entity context as the row.
            // Its relative bindings now resolve to this Booking.

            const oViewModel = this.getView().getModel("view");
            const oDraftModel = this.getView().getModel("draft");


            oViewModel.setProperty("/hasSelection", true);
            oViewModel.setProperty("/showHint", false);

            const oTravel = oEvent.getSource().getBindingContext().getObject();

            oDraftModel.setData({
                travelNumber: oTravel.travelNumber,
                destination: oTravel.destination,
                description: oTravel.description,
                startDate: oTravel.startDate,
                endDate: oTravel.endDate,
                status: oTravel.status,
                totalPrice: oTravel.totalPrice,
                currency: oTravel.currency,
                customer: oTravel.customer.name
            }),
                // console.log(oDraftModel)
                oViewModel.editMode = false;
            this._changeFormMode(this, oViewModel.editMode)

        },

        _emptyForm: function () {
            this.getView().getModel("draft").setData({
                travelNumber: "",
                destination: "",
                description: "",
                startDate: "",
                endDate: "",
                status: "Open",
                totalPrice: 0,
                currency: "",
                customer: ""
            })
        },

        _changeFormMode(controller, bMode) {
            controller.byId("destinationInput").setProperty("editable", bMode)
            controller.byId("descriptionInput").setProperty("editable", bMode)
            controller.byId("startDatePicker").setProperty("editable", bMode)
            controller.byId("endDatePicker").setProperty("editable", bMode)
            controller.byId("statusInput").setProperty("editable", bMode)
            controller.byId("totalPriceInput").setProperty("editable", bMode)
            controller.byId("customerNameInput").setProperty("editable", bMode)

            controller.byId("saveButton").setProperty("visible", bMode)
        },

        onEdit: function (oEvent) {
            const oViewModel = this.getView().getModel("view")
            oViewModel.editMode = true;
            this._changeFormMode(this, oViewModel.editMode)
            this.byId("destinationInput").focus()
        },

        onSave: async function () {
            const oDraftModel = this.getView().getModel("draft")
            const oViewModel = this.getView().getModel("view");
            const oContext = this._oSelectedTravelContext;

            if (oContext) {
                [
                    "destination",
                    "description",
                    "startDate",
                    "endDate",
                    "status",
                    "totalPrice",
                    "currency"
                ].forEach((sProperty) => {
                    oContext.setProperty(
                        sProperty,
                        oDraftModel.getProperty("/" + sProperty)
                    );
                });
                this._applyServerQuery()
            } else {
                this._oSelectedTravelContext = null;
                const oDraft = this.getView().getModel("draft").getData();
                console.log(oDraftModel)
                const newTravelNumber = await this.getNewTravelNumber();
                const oData = {
                    travelNumber: newTravelNumber,
                    description: oDraft.description.trim(),
                    destination: oDraft.destination.trim(),
                    startDate: oDraft.startDate,
                    endDate: oDraft.endDate,
                    totalPrice: oDraft.totalPrice.toFixed(2),
                    currency: oDraft.currency || "EUR",
                    status: oDraft.status || "Open"
                };

                const oCreatedContext = this.byId("travelList")
                    .getBinding("items")
                    .create(oData);
                oCreatedContext.created().then(() => { this._applyServerQuery() })

            }
            oViewModel.editMode = false;
            this._changeFormMode(this, oViewModel.editMode)
        },

        onAddTravel: function () {
            const oViewModel = this.getView().getModel("view")
            this._emptyForm()
            oViewModel.setProperty("/hasSelection", true);
            oViewModel.setProperty("/showHint", false);

            oViewModel.editMode = true;
            this._changeFormMode(this, oViewModel.editMode)
            this.byId("destinationInput").focus()
        },

        getNewTravelNumber: async function () {
            const oListBinding = this.byId("travelList")
                .getBinding("items");

            const aContexts = await oListBinding.requestContexts(0, Infinity);
            const iHighestNumber = aContexts.reduce((iHighest, oContext) => {
                const sTravelNumber = oContext.getProperty("travelNumber");
                const oMatch = /^TR-(1\d{3})$/.exec(sTravelNumber || "");

                return oMatch
                    ? Math.max(iHighest, Number(oMatch[1]))
                    : iHighest;
            }, 999);

            return `TR-${String(iHighestNumber + 1).padStart(4, "0")}`;
        }
    });
});

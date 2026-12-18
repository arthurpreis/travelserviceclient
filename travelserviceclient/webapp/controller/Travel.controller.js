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
        },

        onSave: function () {
            const oDraftModel = this.getView().getModel("draft")
            const oViewModel = this.getView().getModel("view");
            const oContext = this._oSelectedTravelContext;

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

            oViewModel.editMode = false;
            this._changeFormMode(this, oViewModel.editMode)
            this._applyServerQuery()
        }
    });
});